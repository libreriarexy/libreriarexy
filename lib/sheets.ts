import { DatabaseAdapter, Product, User, Order, OrderItem, Banner, PrintSupply, PrintRate, CashMovement, PaymentMethod, CashMovementType } from "@/types";
import { google } from "googleapis";
import { DEFAULT_PRINT_SUPPLIES, DEFAULT_PRINT_RATES } from "./printing";

const DEFAULT_BANNERS: Banner[] = [
    {
        id: "b1",
        imageUrl: "/images/banners/banner_redes.png",
        title: "Rexy en Instagram",
        description: "Seguinos para enterarte de ingresos, sorteos y tips escolares.",
        buttonText: "Visitar Instagram",
        link: "https://www.instagram.com/rexy.libreria/",
        active: true,
        order: 1,
        createdAt: new Date().toISOString()
    },
    {
        id: "b2",
        imageUrl: "/images/banners/banner_escolar.png",
        title: "Listas Escolares 2027",
        description: "Traenos tu lista y llevate todo con un 15% de descuento. ¡Ahorrá tiempo y dinero!",
        buttonText: "Ver Promociones",
        link: "/catalog",
        active: true,
        order: 2,
        createdAt: new Date().toISOString()
    }
];

// Configuración de columnas esperada en Google Sheets
// Hoja: 'Productos'
// A: ID
// B: Nombre
// C: Descripción
// D: Precio
// E: Stock
// F: Categoría
// G: Imagen URL
// H: Activo (TRUE/FALSE)
// I: Detalle
// J: Costo
// K: Etiqueta (Oferta, Nuevo, Destacado, etc.)

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

function getAuth() {
    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (!clientEmail || !privateKey) {
        throw new Error("Faltan credenciales de Google Sheets");
    }

    return new google.auth.GoogleAuth({
        credentials: {
            client_email: clientEmail,
            private_key: privateKey,
        },
        scopes: SCOPES,
    });
}

/**
 * Parses values from Sheets that might use comma as decimal separator or have currency symbols.
 * Handles: "1.234,56", "1330,00", "$ 1.234" etc.
 */
function parseSheetsNumber(val: any): number {
    if (val === undefined || val === null || val === "") return 0;
    let s = val.toString();

    // If it has a comma and a dot, it's definitely a formatted number 1.234,56
    // If it only has a comma, it's a decimal separator 1330,00
    if (s.includes(',') && !s.includes('.')) {
        s = s.replace(',', '.');
    } else if (s.includes(',') && s.includes('.')) {
        // Standard AR/ES format: 1.234,56 -> remove dots, replace comma
        s = s.replace(/\./g, '').replace(',', '.');
    }

    // Clean up any remaining non-numeric chars except minus and dot
    const clean = s.replace(/[^0-9.-]/g, "");
    return parseFloat(clean) || 0;
}

export const googleSheetsDb: DatabaseAdapter = {
    // --- Productos ---
    async getProducts() {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });

            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            console.log("Fetching from Spreadsheet ID:", spreadsheetId ? "DEFINED" : "UNDEFINED");
            const range = 'Productos!A2:K'; // ID, Nombre, Desc, Precio, Stock, Cat, Imagen, Activo, Detalle, Costo, Etiqueta

            const response = await sheets.spreadsheets.values.get({
                spreadsheetId,
                range,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows.map((row, idx) => {
                const imageString = row[6] || "";
                const allImages = imageString.split(',').map((s: string) => s.trim()).filter(Boolean);
                const rawId = (row[0] || "").toString().trim();
                const nameSlug = (row[1] || `ROW_${idx + 2}`)
                    .toString()
                    .trim()
                    .toUpperCase()
                    .replace(/[^A-Z0-9]+/g, "_")
                    .slice(0, 32);
                const stableId = rawId || `AUTO_${nameSlug}_${idx + 2}`;

                return {
                    id: stableId,
                    name: row[1] || "Sin Nombre",
                    description: row[2] || "",
                    price: parseSheetsNumber(row[3]),
                    stock: parseSheetsNumber(row[4]),
                    category: row[5] || "General",
                    imageUrl: allImages[0] || "",
                    images: allImages.slice(1),
                    active: row[7] === "TRUE",
                    details: row[8] || "",
                    cost: parseSheetsNumber(row[9]),
                    tag: row[10] ? row[10].trim() : "",
                };
            });
        } catch (error) {
            console.error("Error fetching products from Sheets:", error);
            return [];
        }
    },

    async getProduct(id: string) {
        const products = await this.getProducts();
        return products.find(p => p.id === id) || null;
    },

    async updateStock(productId: string, delta: number) {
        try {
            const products = await this.getProducts();
            const index = products.findIndex(p => p.id === productId);
            if (index === -1) return false;

            const rowNumber = index + 2; // +1 for 0-indexed, +1 for headers
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });

            // Get current stock to be safe, or just trust the delta?
            // Safer to just update based on the sheet's current value?
            // For now, simple update in sheet cell E (Col 4)
            const currentStock = products[index].stock;
            const newStock = currentStock + delta;

            await sheets.spreadsheets.values.update({
                spreadsheetId: process.env.GOOGLE_SHEETS_ID,
                range: `Productos!E${rowNumber}`,
                valueInputOption: 'RAW',
                requestBody: { values: [[newStock]] }
            });
            return true;
        } catch (error) {
            console.error("Error updating stock in Sheets:", error);
            return false;
        }
    },

    async createProduct(product: Product) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const allImages = [product.imageUrl, ...(product.images || [])].filter(Boolean).join(", ");
            const row = [
                product.id || crypto.randomUUID(),
                product.name || "Sin Nombre",
                product.description || "",
                product.price ?? 0,
                product.stock ?? 0,
                product.category || "General",
                allImages,
                product.active ? "TRUE" : "FALSE",
                product.details || "",
                product.cost ?? 0,
                product.tag || ""
            ];

            await sheets.spreadsheets.values.append({
                spreadsheetId,
                range: 'Productos!A:K',
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [row] }
            });
        } catch (error) {
            console.error("Error creating product in Sheets:", error);
            throw error;
        }
    },

    async updateProduct(product: Product) {
        try {
            const products = await this.getProducts();
            const index = products.findIndex(p => p.id === product.id);
            if (index === -1) return;

            const rowNumber = index + 2;
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const allImages = [product.imageUrl, ...(product.images || [])].filter(Boolean).join(", ");
            const row = [
                product.id,
                product.name || "Sin Nombre",
                product.description || "",
                product.price ?? 0,
                product.stock ?? 0,
                product.category || "General",
                allImages,
                product.active ? "TRUE" : "FALSE",
                product.details || "",
                product.cost ?? 0,
                product.tag || ""
            ];

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `Productos!A${rowNumber}:K${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [row] }
            });
        } catch (error) {
            console.error("Error updating product in Sheets:", error);
            throw error;
        }
    },

    async deleteProduct(id: string) {
        try {
            const products = await this.getProducts();
            const index = products.findIndex(p => p.id === id);
            if (index === -1) return;

            const rowNumber = index + 2;
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            // Desactivar el producto (Activo = FALSE)
            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `Productos!H${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [["FALSE"]] }
            });
        } catch (error) {
            console.error("Error deleting product in Sheets:", error);
            throw error;
        }
    },

    // --- Usuarios (Lectura básica, Escritura compleja omitida por brevedad en este paso) ---
    // --- Usuarios ---
    // Hoja: 'Usuarios'
    // A: ID, B: Email, C: Name, D: Role, E: Balance, F: Approved, G: CreatedAt, H: Address, I: Phone

    async getUsers() {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'Usuarios!A2:J';

            const response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows.map((row) => ({
                id: row[0],
                email: row[1],
                name: row[2],
                role: row[3] as any,
                balance: parseFloat(row[4]) || 0,
                approved: row[5] === "TRUE",
                createdAt: row[6],
                address: row[7] || "",
                phone: row[8] || "",
                password: row[9] || "",
            }));
        } catch (error) {
            console.error("Error get users:", error);
            return [];
        }
    },

    async getUserByEmail(email: string) {
        // 1. Check Hardcoded Admin
        if (email === "admin@webrexy.com") {
            return {
                id: "u1",
                email: "admin@webrexy.com",
                name: "Administrador",
                role: "ADMIN",
                balance: 0,
                approved: true,
                createdAt: new Date().toISOString(),
                address: "Oficina Central",
                phone: "000-0000",
                password: "admin", // Demo password
            } as User;
        }

        // 2. Check Sheets
        const users = await this.getUsers();
        return users.find(u => u.email === email) || null;
    },

    async createUser(user: User) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            await sheets.spreadsheets.values.append({
                spreadsheetId,
                range: 'Usuarios!A:J',
                valueInputOption: 'USER_ENTERED',
                requestBody: {
                    values: [[
                        user.id,
                        user.email,
                        user.name,
                        user.role,
                        user.balance,
                        user.approved ? "TRUE" : "FALSE",
                        user.createdAt,
                        user.address || "",
                        user.phone || "",
                        user.password || ""
                    ]]
                }
            });
        } catch (error) {
            console.error("Error creating user:", error);
            throw error;
        }
    },

    async updateUser(user: User) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const users = await this.getUsers();
            const index = users.findIndex(u => u.id === user.id);
            if (index === -1) return;

            const rowNumber = index + 2;

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `Usuarios!A${rowNumber}:J${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: {
                    values: [[
                        user.id,
                        user.email,
                        user.name,
                        user.role,
                        user.balance,
                        user.approved ? "TRUE" : "FALSE",
                        user.createdAt,
                        user.address || "",
                        user.phone || "",
                        user.password || ""
                    ]]
                }
            });
        } catch (error) {
            console.error("Error updating user:", error);
            throw error;
        }
    },

    async updateUserBalance(userId: string, delta: number) {
        // Implementación simplificada
    },
    async toggleUserApproval(userId: string, approved: boolean) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const users = await this.getUsers();
            const userIndex = users.findIndex(u => u.id === userId);

            if (userIndex === -1) return;

            const rowNumber = userIndex + 2;

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `Usuarios!F${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [[approved ? "TRUE" : "FALSE"]] }
            });

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `Usuarios!D${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [[approved ? "CLIENT" : "PENDING"]] }
            });

        } catch (error) {
            console.error("Error toggle user approval:", error);
        }
    },

    // --- Pedidos ---
    // Hoja: 'Pedidos'
    // A: ID, B: UserID, C: UserEmail, D: Total, E: Profit, F: Status, G: CreatedAt, H: Items(JSON), I: PaymentMethod, J: CustomerName, K: PaidCash, L: PaidDigital

    async getOrders() {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'Pedidos!A2:L';

            const response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows.map((row) => {
                // Defensive reading of columns to avoid errors if sheet is malformed
                const id = (row[0] || "").toString().trim();
                const userId = (row[1] || "").toString().trim();
                const userEmail = (row[2] || "").toString().trim();
                const total = parseSheetsNumber(row[3]);
                const profit = parseSheetsNumber(row[4]);
                const status = (row[5] || "PENDING") as any;
                const createdAt = row[6] || new Date().toISOString();
                const itemsJson = row[7] || "[]";
                const rawMethod = (row[8] || "CASH").toString().trim().toUpperCase();
                const paymentMethod: PaymentMethod =
                    rawMethod === "DIGITAL" ? "DIGITAL" : rawMethod === "COMBINED" ? "COMBINED" : "CASH";
                const customerName = (row[9] || "").toString().trim();
                const hasCashCol = row[10] !== undefined && row[10] !== null && row[10].toString().trim() !== "";
                const hasDigitalCol = row[11] !== undefined && row[11] !== null && row[11].toString().trim() !== "";

                // Compatibilidad hacia atrás para pedidos viejos sin columnas K/L
                const paidCash = hasCashCol
                    ? parseSheetsNumber(row[10])
                    : paymentMethod === "DIGITAL"
                    ? 0
                    : total;
                const paidDigital = hasDigitalCol
                    ? parseSheetsNumber(row[11])
                    : paymentMethod === "DIGITAL"
                    ? total
                    : 0;

                let items = [];
                try {
                    items = JSON.parse(itemsJson);
                } catch (e) {
                    console.error("Error parsing items for order", id, e);
                }

                return {
                    id,
                    userId,
                    userEmail,
                    customerName,
                    total,
                    profit,
                    status,
                    paymentMethod,
                    paidCash,
                    paidDigital,
                    createdAt,
                    updatedAt: createdAt,
                    items,
                };
            });
        } catch (error) {
            console.error("Error get orders:", error);
            return [];
        }
    },

    async getOrdersByUser(userId: string) {
        const orders = await this.getOrders();
        // Get user email to be sure
        const users = await this.getUsers();
        const user = users.find(u => u.id === userId);
        const userEmail = user?.email;

        return orders.filter(o =>
            o.userId === userId ||
            (userEmail && o.userEmail === userEmail)
        );
    },

    async createOrder(order: Order) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const row = [
                order.id || crypto.randomUUID(),
                order.userId || "",
                order.userEmail || "",
                order.total || 0,
                order.profit || 0,
                order.status || "PENDING",
                order.createdAt || new Date().toISOString(),
                JSON.stringify(order.items || []),
                order.paymentMethod || "CASH",
                order.customerName || "",
                order.paidCash ?? (order.paymentMethod === "DIGITAL" ? 0 : order.total || 0),
                order.paidDigital ?? (order.paymentMethod === "DIGITAL" ? order.total || 0 : 0)
            ];

            await sheets.spreadsheets.values.append({
                spreadsheetId,
                range: 'Pedidos!A:L',
                valueInputOption: 'USER_ENTERED',
                requestBody: {
                    values: [row]
                }
            });
            return order.id;
        } catch (error) {
            console.error("Error creating order:", error);
            throw error;
        }
    },

    async updateOrderStatus(orderId: string, status: Order['status']) {
        try {
            const orders = await this.getOrders();
            const index = orders.findIndex(o => o.id === orderId);
            if (index === -1) return;

            const rowNumber = index + 2;
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });

            await sheets.spreadsheets.values.update({
                spreadsheetId: process.env.GOOGLE_SHEETS_ID,
                range: `Pedidos!F${rowNumber}`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [[status]] }
            });
        } catch (error) {
            console.error("Error updating order status in Sheets:", error);
        }
    },

    async updateOrderPayment(orderId: string, paidCash: number, paidDigital: number, paymentMethod: PaymentMethod) {
        try {
            const orders = await this.getOrders();
            const index = orders.findIndex(o => o.id === orderId);
            if (index === -1) return;

            const rowNumber = index + 2;
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId,
                requestBody: {
                    valueInputOption: 'USER_ENTERED',
                    data: [
                        { range: `Pedidos!I${rowNumber}`, values: [[paymentMethod]] },
                        { range: `Pedidos!K${rowNumber}:L${rowNumber}`, values: [[paidCash, paidDigital]] }
                    ]
                }
            });
        } catch (error) {
            console.error("Error updating order payment in Sheets:", error);
            throw error;
        }
    },

    async updateOrderItemsAndProfit(orderId: string, items: OrderItem[], profit: number) {
        try {
            const orders = await this.getOrders();
            const index = orders.findIndex(o => o.id === orderId);
            if (index === -1) return;

            const rowNumber = index + 2;
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            await sheets.spreadsheets.values.batchUpdate({
                spreadsheetId,
                requestBody: {
                    valueInputOption: 'USER_ENTERED',
                    data: [
                        { range: `Pedidos!E${rowNumber}`, values: [[profit]] },
                        { range: `Pedidos!H${rowNumber}`, values: [[JSON.stringify(items)]] }
                    ]
                }
            });
        } catch (error) {
            console.error("Error updating order items/profit in Sheets:", error);
            throw error;
        }
    },

    // --- Banners ---
    // Hoja: 'Banners'
    // A: ID, B: Imagen URL, C: Título, D: Descripción, E: Link, F: Texto Botón, G: Activo, H: Orden, I: Fecha
    async getBanners() {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'Banners!A2:I';

            let response;
            try {
                response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            } catch (sheetErr: any) {
                // Si la hoja no existe, intentamos inicializarla con los valores por defecto
                console.log("Hoja Banners no encontrada, intentando crearla...");
                try {
                    await sheets.spreadsheets.batchUpdate({
                        spreadsheetId,
                        requestBody: {
                            requests: [{ addSheet: { properties: { title: 'Banners' } } }]
                        }
                    });
                    const headers = ['ID', 'Imagen URL', 'Título', 'Descripción', 'Link', 'Texto Botón', 'Activo', 'Orden', 'Fecha'];
                    const defaultRows = DEFAULT_BANNERS.map(b => [
                        b.id, b.imageUrl, b.title || '', b.description || '', b.link || '', b.buttonText || '', b.active ? 'TRUE' : 'FALSE', b.order || 0, b.createdAt || ''
                    ]);
                    await sheets.spreadsheets.values.update({
                        spreadsheetId,
                        range: 'Banners!A1:I',
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [headers, ...defaultRows] }
                    });
                } catch (createErr) {
                    console.warn("No se pudo crear automáticamente la hoja Banners:", createErr);
                }
                return [...DEFAULT_BANNERS];
            }

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [...DEFAULT_BANNERS];

            const banners = rows.map((row) => ({
                id: (row[0] || crypto.randomUUID()).toString().trim(),
                imageUrl: (row[1] || '').toString().trim(),
                title: (row[2] || '').toString(),
                description: (row[3] || '').toString(),
                link: (row[4] || '').toString().trim(),
                buttonText: (row[5] || '').toString().trim(),
                active: (row[6] || 'TRUE').toString().trim().toUpperCase() === 'TRUE',
                order: parseInt(row[7]) || 0,
                createdAt: (row[8] || new Date().toISOString()).toString()
            })).filter(b => Boolean(b.imageUrl));

            return banners.length > 0 ? banners.sort((a, b) => (a.order || 0) - (b.order || 0)) : [...DEFAULT_BANNERS];
        } catch (error) {
            console.error("Error fetching banners from Sheets, using defaults:", error);
            return [...DEFAULT_BANNERS];
        }
    },

    async saveBanner(banner: Banner) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const current = await this.getBanners();
            const index = current.findIndex(b => b.id === banner.id);

            const row = [
                banner.id || crypto.randomUUID(),
                banner.imageUrl || '',
                banner.title || '',
                banner.description || '',
                banner.link || '',
                banner.buttonText || '',
                banner.active ? 'TRUE' : 'FALSE',
                banner.order ?? 0,
                banner.createdAt || new Date().toISOString()
            ];

            if (index !== -1) {
                const rowNumber = index + 2;
                await sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: `Banners!A${rowNumber}:I${rowNumber}`,
                    valueInputOption: 'USER_ENTERED',
                    requestBody: { values: [row] }
                });
            } else {
                await sheets.spreadsheets.values.append({
                    spreadsheetId,
                    range: 'Banners!A:I',
                    valueInputOption: 'USER_ENTERED',
                    requestBody: { values: [row] }
                });
            }
        } catch (error) {
            console.error("Error saving banner to Sheets:", error);
            throw error;
        }
    },

    async deleteBanner(id: string) {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const current = await this.getBanners();
            const filtered = current.filter(b => b.id !== id);

            // Limpiar datos existentes
            await sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: 'Banners!A2:I'
            });

            if (filtered.length > 0) {
                const newRows = filtered.map((b, idx) => [
                    b.id,
                    b.imageUrl,
                    b.title || '',
                    b.description || '',
                    b.link || '',
                    b.buttonText || '',
                    b.active ? 'TRUE' : 'FALSE',
                    idx + 1,
                    b.createdAt || new Date().toISOString()
                ]);

                await sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: 'Banners!A2:I',
                    valueInputOption: 'USER_ENTERED',
                    requestBody: { values: newRows }
                });
            }
        } catch (error) {
            console.error("Error deleting banner in Sheets:", error);
            throw error;
        }
    },

    // --- Tintas, Hojas e Impresiones ---
    // Hoja: 'InsumosImpresion'
    // A: ID, B: Tipo, C: ColorTinta, D: Nombre, E: CostoPack, F: HojasPorPack, G: MargenVenta, H: PackProductID, I: UnitProductID, J: VendeSuelta, K: Activo
    async getPrintSupplies(): Promise<PrintSupply[]> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'InsumosImpresion!A2:K';

            let response;
            try {
                response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            } catch {
                console.log("Hoja InsumosImpresion no encontrada, creándola con valores por defecto...");
                try {
                    await sheets.spreadsheets.batchUpdate({
                        spreadsheetId,
                        requestBody: {
                            requests: [{ addSheet: { properties: { title: 'InsumosImpresion' } } }]
                        }
                    });
                    const headers = [
                        'ID', 'Tipo', 'ColorTinta', 'Nombre', 'CostoPack', 'HojasPorPack',
                        'MargenVenta', 'PackProductID', 'UnitProductID', 'VendeSuelta', 'Activo'
                    ];
                    const defaultRows = DEFAULT_PRINT_SUPPLIES.map(s => [
                        s.id, s.type, s.inkColor || '', s.name, s.packCost, s.unitsPerPack,
                        s.saleMarkup, s.packProductId || '', s.unitProductId || '',
                        s.sellUnit ? 'TRUE' : 'FALSE', s.active ? 'TRUE' : 'FALSE'
                    ]);
                    await sheets.spreadsheets.values.update({
                        spreadsheetId,
                        range: 'InsumosImpresion!A1:K',
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [headers, ...defaultRows] }
                    });
                } catch (createErr) {
                    console.warn("No se pudo crear automáticamente la hoja InsumosImpresion:", createErr);
                }
                return DEFAULT_PRINT_SUPPLIES.map(s => ({ ...s }));
            }

            const rows = response.data.values;
            if (!rows || rows.length === 0) return DEFAULT_PRINT_SUPPLIES.map(s => ({ ...s }));

            return rows
                .filter(row => row[0] || row[3])
                .map((row): PrintSupply => ({
                    id: (row[0] || crypto.randomUUID()).toString().trim(),
                    type: ((row[1] || 'PAPER').toString().trim().toUpperCase() === 'INK' ? 'INK' : 'PAPER'),
                    inkColor: ((row[2] || '').toString().trim().toUpperCase()) as any,
                    name: (row[3] || 'Sin Nombre').toString().trim(),
                    packCost: parseSheetsNumber(row[4]),
                    unitsPerPack: Math.max(1, parseSheetsNumber(row[5]) || 1),
                    saleMarkup: parseSheetsNumber(row[6]),
                    packProductId: (row[7] || '').toString().trim(),
                    unitProductId: (row[8] || '').toString().trim(),
                    sellUnit: (row[9] || 'FALSE').toString().trim().toUpperCase() === 'TRUE',
                    active: (row[10] || 'TRUE').toString().trim().toUpperCase() !== 'FALSE',
                }));
        } catch (error) {
            console.error("Error fetching print supplies from Sheets:", error);
            return DEFAULT_PRINT_SUPPLIES.map(s => ({ ...s }));
        }
    },

    async savePrintSupplies(supplies: PrintSupply[]): Promise<void> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            // Ensure sheet exists
            try {
                await sheets.spreadsheets.values.get({ spreadsheetId, range: 'InsumosImpresion!A1:A1' });
            } catch {
                await sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [{ addSheet: { properties: { title: 'InsumosImpresion' } } }]
                    }
                });
            }

            await sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: 'InsumosImpresion!A1:K'
            });

            const headers = [
                'ID', 'Tipo', 'ColorTinta', 'Nombre', 'CostoPack', 'HojasPorPack',
                'MargenVenta', 'PackProductID', 'UnitProductID', 'VendeSuelta', 'Activo'
            ];
            const rows = supplies.map(s => [
                s.id || crypto.randomUUID(),
                s.type,
                s.inkColor || '',
                s.name,
                s.packCost ?? 0,
                Math.max(1, s.unitsPerPack ?? 1),
                s.saleMarkup ?? 70,
                s.packProductId || '',
                s.unitProductId || '',
                s.sellUnit ? 'TRUE' : 'FALSE',
                s.active ? 'TRUE' : 'FALSE'
            ]);

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: 'InsumosImpresion!A1:K',
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [headers, ...rows] }
            });
        } catch (error) {
            console.error("Error saving print supplies to Sheets:", error);
            throw error;
        }
    },

    // Hoja: 'TarifasImpresion'
    // A: ID, B: Grupo, C: Nombre, D: PaperSupplyID, E: InkMode, F: BwYield, G: ColorYield, H: BlackInColorRatio, I: Sides, J: CoverageMultiplier, K: MarginX1, L: MarginX10, M: MarginX50, N: MarginX130, O: Activo
    async getPrintRates(): Promise<PrintRate[]> {
        const parseNullable = (val: any): number | null => {
            if (val === undefined || val === null) return null;
            const str = val.toString().trim();
            if (str === '' || str === '-') return null;
            return parseSheetsNumber(str);
        };

        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'TarifasImpresion!A2:O';

            let response;
            try {
                response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            } catch {
                console.log("Hoja TarifasImpresion no encontrada, creándola con valores por defecto...");
                try {
                    await sheets.spreadsheets.batchUpdate({
                        spreadsheetId,
                        requestBody: {
                            requests: [{ addSheet: { properties: { title: 'TarifasImpresion' } } }]
                        }
                    });
                    const headers = [
                        'ID', 'Grupo', 'Nombre', 'PaperSupplyID', 'InkMode', 'BwYield', 'ColorYield',
                        'BlackInColorRatio', 'Sides', 'CoverageMultiplier',
                        'MarginX1', 'MarginX10', 'MarginX50', 'MarginX130', 'Activo'
                    ];
                    const defaultRows = DEFAULT_PRINT_RATES.map(r => [
                        r.id, r.group, r.name, r.paperSupplyId, r.inkMode, r.bwYield, r.colorYield,
                        r.blackInColorRatio, r.sides, r.coverageMultiplier,
                        r.marginX1 ?? '', r.marginX10 ?? '', r.marginX50 ?? '', r.marginX130 ?? '',
                        r.active ? 'TRUE' : 'FALSE'
                    ]);
                    await sheets.spreadsheets.values.update({
                        spreadsheetId,
                        range: 'TarifasImpresion!A1:O',
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [headers, ...defaultRows] }
                    });
                } catch (createErr) {
                    console.warn("No se pudo crear automáticamente la hoja TarifasImpresion:", createErr);
                }
                return DEFAULT_PRINT_RATES.map(r => ({ ...r }));
            }

            const rows = response.data.values;
            if (!rows || rows.length === 0) return DEFAULT_PRINT_RATES.map(r => ({ ...r }));

            return rows
                .filter(row => row[0] || row[2])
                .map((row): PrintRate => {
                    const rawMode = (row[4] || 'BW').toString().trim().toUpperCase();
                    const inkMode = (rawMode === 'COLOR' || rawMode === 'PHOTO_CMYK' ? rawMode : 'BW') as PrintRate['inkMode'];
                    return {
                        id: (row[0] || crypto.randomUUID()).toString().trim(),
                        group: (row[1] || 'PAPELES ESPECIALES').toString().trim(),
                        name: (row[2] || 'Sin Nombre').toString().trim(),
                        paperSupplyId: (row[3] || 'paper_a4').toString().trim(),
                        inkMode,
                        bwYield: Math.max(1, parseSheetsNumber(row[5]) || 4500),
                        colorYield: Math.max(1, parseSheetsNumber(row[6]) || 7500),
                        blackInColorRatio: parseSheetsNumber(row[7]),
                        sides: Math.max(1, parseSheetsNumber(row[8]) || 1),
                        coverageMultiplier: Math.max(1, parseSheetsNumber(row[9]) || 1),
                        marginX1: parseNullable(row[10]),
                        marginX10: parseNullable(row[11]),
                        marginX50: parseNullable(row[12]),
                        marginX130: parseNullable(row[13]),
                        active: (row[14] || 'TRUE').toString().trim().toUpperCase() !== 'FALSE',
                    };
                });
        } catch (error) {
            console.error("Error fetching print rates from Sheets:", error);
            return DEFAULT_PRINT_RATES.map(r => ({ ...r }));
        }
    },

    async savePrintRates(rates: PrintRate[]): Promise<void> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            try {
                await sheets.spreadsheets.values.get({ spreadsheetId, range: 'TarifasImpresion!A1:A1' });
            } catch {
                await sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [{ addSheet: { properties: { title: 'TarifasImpresion' } } }]
                    }
                });
            }

            await sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: 'TarifasImpresion!A1:O'
            });

            const headers = [
                'ID', 'Grupo', 'Nombre', 'PaperSupplyID', 'InkMode', 'BwYield', 'ColorYield',
                'BlackInColorRatio', 'Sides', 'CoverageMultiplier',
                'MarginX1', 'MarginX10', 'MarginX50', 'MarginX130', 'Activo'
            ];
            const rows = rates.map(r => [
                r.id || crypto.randomUUID(),
                r.group,
                r.name,
                r.paperSupplyId,
                r.inkMode,
                r.bwYield,
                r.colorYield,
                r.blackInColorRatio,
                r.sides,
                r.coverageMultiplier,
                r.marginX1 === null || r.marginX1 === undefined ? '' : r.marginX1,
                r.marginX10 === null || r.marginX10 === undefined ? '' : r.marginX10,
                r.marginX50 === null || r.marginX50 === undefined ? '' : r.marginX50,
                r.marginX130 === null || r.marginX130 === undefined ? '' : r.marginX130,
                r.active ? 'TRUE' : 'FALSE'
            ]);

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: 'TarifasImpresion!A1:O',
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [headers, ...rows] }
            });
        } catch (error) {
            console.error("Error saving print rates to Sheets:", error);
            throw error;
        }
    },

    // --- Movimientos de Caja (Gastos, Proveedores, Rendimientos MP, Ajustes) ---
    // Hoja: 'MovimientosCaja'
    // A: ID, B: Fecha, C: Tipo, D: MedioPago, E: Monto, F: Detalle, G: Proveedor, H: NroFactura, I: LinkFactura
    async getCashMovements(): Promise<CashMovement[]> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
            const range = 'MovimientosCaja!A2:I';

            let response;
            try {
                response = await sheets.spreadsheets.values.get({ spreadsheetId, range });
            } catch {
                try {
                    await sheets.spreadsheets.batchUpdate({
                        spreadsheetId,
                        requestBody: {
                            requests: [{ addSheet: { properties: { title: 'MovimientosCaja' } } }]
                        }
                    });
                    const headers = [
                        'ID', 'Fecha', 'Tipo', 'MedioPago', 'Monto', 'Detalle', 'Proveedor', 'NroFactura', 'LinkFactura'
                    ];
                    await sheets.spreadsheets.values.update({
                        spreadsheetId,
                        range: 'MovimientosCaja!A1:I1',
                        valueInputOption: 'USER_ENTERED',
                        requestBody: { values: [headers] }
                    });
                } catch (createErr) {
                    console.warn("No se pudo crear automáticamente la hoja MovimientosCaja:", createErr);
                }
                return [];
            }

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows
                .filter(row => row[0])
                .map((row): CashMovement => ({
                    id: (row[0] || "").toString().trim(),
                    date: (row[1] || new Date().toISOString()).toString(),
                    type: ((row[2] || "OTHER_EXPENSE").toString().trim().toUpperCase()) as CashMovementType,
                    paymentMethod: ((row[3] || "CASH").toString().trim().toUpperCase() === "DIGITAL" ? "DIGITAL" : "CASH"),
                    amount: parseSheetsNumber(row[4]),
                    description: (row[5] || "").toString(),
                    supplier: (row[6] || "").toString(),
                    invoiceNumber: (row[7] || "").toString(),
                    invoiceUrl: (row[8] || "").toString(),
                }));
        } catch (error) {
            console.error("Error fetching cash movements from Sheets:", error);
            return [];
        }
    },

    async addCashMovement(movement: CashMovement): Promise<void> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            try {
                await sheets.spreadsheets.values.get({ spreadsheetId, range: 'MovimientosCaja!A1:A1' });
            } catch {
                await sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [{ addSheet: { properties: { title: 'MovimientosCaja' } } }]
                    }
                });
                const headers = [
                    'ID', 'Fecha', 'Tipo', 'MedioPago', 'Monto', 'Detalle', 'Proveedor', 'NroFactura', 'LinkFactura'
                ];
                await sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: 'MovimientosCaja!A1:I1',
                    valueInputOption: 'USER_ENTERED',
                    requestBody: { values: [headers] }
                });
            }

            const row = [
                movement.id || crypto.randomUUID(),
                movement.date || new Date().toISOString(),
                movement.type,
                movement.paymentMethod,
                movement.amount,
                movement.description || "",
                movement.supplier || "",
                movement.invoiceNumber || "",
                movement.invoiceUrl || ""
            ];

            await sheets.spreadsheets.values.append({
                spreadsheetId,
                range: 'MovimientosCaja!A:I',
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: [row] }
            });
        } catch (error) {
            console.error("Error adding cash movement to Sheets:", error);
            throw error;
        }
    },

    async deleteCashMovement(id: string): Promise<void> {
        try {
            const auth = getAuth();
            const sheets = google.sheets({ version: 'v4', auth });
            const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

            const current = await this.getCashMovements();
            const filtered = current.filter(m => m.id !== id);

            await sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: 'MovimientosCaja!A2:I'
            });

            if (filtered.length > 0) {
                const newRows = filtered.map(m => [
                    m.id,
                    m.date,
                    m.type,
                    m.paymentMethod,
                    m.amount,
                    m.description || "",
                    m.supplier || "",
                    m.invoiceNumber || "",
                    m.invoiceUrl || ""
                ]);
                await sheets.spreadsheets.values.update({
                    spreadsheetId,
                    range: 'MovimientosCaja!A2:I',
                    valueInputOption: 'USER_ENTERED',
                    requestBody: { values: newRows }
                });
            }
        } catch (error) {
            console.error("Error deleting cash movement from Sheets:", error);
            throw error;
        }
    }
};
