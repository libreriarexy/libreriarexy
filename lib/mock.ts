import { DatabaseAdapter, Order, Product, User, Banner, PrintSupply, PrintRate, CashMovement, PaymentMethod } from "@/types";
import { DEFAULT_PRINT_SUPPLIES, DEFAULT_PRINT_RATES } from "./printing";

// Initial Mock Data
let PRODUCTS: Product[] = [
    {
        id: "p1",
        name: "Cuaderno Premium A4",
        description: "Cuaderno de tapa dura, 100 hojas, papel ahuesado.",
        price: 4500,
        stock: 50,
        category: "Papelería",
        imageUrl: "https://placehold.co/400?text=Cuaderno+A4",
        active: true,
        cost: 2500,
        tag: "Destacado",
    },
    {
        id: "p2",
        name: "Bolígrafo Gel Negro",
        description: "Punta 0.5mm, tinta de secado rápido.",
        price: 1200,
        stock: 200,
        category: "Escritura",
        imageUrl: "https://placehold.co/400?text=Boligrafo",
        active: true,
        cost: 600,
        tag: "Oferta",
    },
    {
        id: "p3",
        name: "Mochila Escolar",
        description: "Resistente al agua, múltiples bolsillos.",
        price: 25000,
        stock: 10,
        category: "Accesorios",
        imageUrl: "https://placehold.co/400?text=Mochila",
        active: true,
        cost: 15000,
        tag: "Nuevo",
    },
];

let USERS: User[] = [
    {
        id: "u1",
        email: "admin@webrexy.com",
        name: "Administrador",
        role: "ADMIN",
        balance: 0,
        approved: true,
        createdAt: new Date().toISOString(),
        address: "Oficina Central",
        phone: "000-0000",
        password: "admin",
    },
    {
        id: "u2",
        email: "cliente@demo.com",
        name: "Cliente Demo",
        role: "CLIENT",
        balance: 5000,
        approved: true,
        createdAt: new Date().toISOString(),
        password: "password",
    },
    {
        id: "u3",
        email: "nuevo@demo.com",
        name: "Usuario Pendiente",
        role: "PENDING",
        balance: 0,
        approved: false,
        createdAt: new Date().toISOString(),
        password: "password",
    },
];

let ORDERS: Order[] = [];
let PRINT_SUPPLIES: PrintSupply[] = DEFAULT_PRINT_SUPPLIES.map(s => ({ ...s }));
let PRINT_RATES: PrintRate[] = DEFAULT_PRINT_RATES.map(r => ({ ...r }));
let CASH_MOVEMENTS: CashMovement[] = [];
let BANNERS: Banner[] = [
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
        title: "Listas Escolares 2026",
        description: "Traenos tu lista y llevate todo con un 15% de descuento. ¡Ahorrá tiempo y dinero!",
        buttonText: "Ver Promociones",
        link: "/catalog",
        active: true,
        order: 2,
        createdAt: new Date().toISOString()
    }
];

// Helper to simulate delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockDb: DatabaseAdapter = {
    async getProducts() {
        await delay(100);
        return [...PRODUCTS];
    },

    async getProduct(id: string) {
        await delay(50);
        return PRODUCTS.find((p) => p.id === id) || null;
    },

    async updateStock(productId: string, delta: number) {
        await delay(100);
        const product = PRODUCTS.find((p) => p.id === productId);
        if (!product) return false;

        // Check stock if deducting
        if (delta < 0 && product.stock + delta < 0) {
            return false; // Not enough stock
        }

        product.stock += delta;
        return true;
    },

    async createProduct(product: Product) {
        await delay(100);
        PRODUCTS.unshift(product);
    },

    async updateProduct(product: Product) {
        await delay(100);
        const index = PRODUCTS.findIndex(p => p.id === product.id);
        if (index !== -1) {
            PRODUCTS[index] = { ...product };
        }
    },

    async deleteProduct(id: string) {
        await delay(100);
        PRODUCTS = PRODUCTS.filter(p => p.id !== id);
    },

    async getUsers() {
        await delay(100);
        return [...USERS];
    },

    async getUserByEmail(email: string) {
        await delay(50);
        return USERS.find((u) => u.email === email) || null;
    },

    async createUser(user: User) {
        await delay(100);
        USERS.push(user);
    },

    async updateUser(user: User) {
        await delay(100);
        const index = USERS.findIndex(u => u.id === user.id);
        if (index !== -1) {
            USERS[index] = { ...user };
        }
    },

    async updateUserBalance(userId: string, delta: number) {
        await delay(100);
        const user = USERS.find((u) => u.id === userId);
        if (user) {
            user.balance += delta;
        }
    },

    async toggleUserApproval(userId: string, approved: boolean) {
        await delay(100);
        const user = USERS.find((u) => u.id === userId);
        if (user) {
            user.approved = approved;
            user.role = approved ? 'CLIENT' : 'PENDING';
        }
    },

    async getOrders() {
        await delay(100);
        return [...ORDERS];
    },

    async getOrdersByUser(userId: string) {
        await delay(100);
        return ORDERS.filter(o => o.userId === userId);
    },

    async createOrder(order: Order) {
        await delay(200);
        // In a real DB we would wrap this in a transaction with stock deduction
        // Here we assume stock was checked/deducted by the controller or service before calling createOrder
        ORDERS.push(order);
        return order.id;
    },

    async updateOrderStatus(orderId: string, status: Order['status']) {
        await delay(100);
        const order = ORDERS.find(o => o.id === orderId);
        if (order) {
            order.status = status;
            order.updatedAt = new Date().toISOString();
        }
    },

    async updateOrderPayment(orderId: string, paidCash: number, paidDigital: number, paymentMethod: PaymentMethod) {
        await delay(100);
        const order = ORDERS.find(o => o.id === orderId);
        if (order) {
            order.paidCash = paidCash;
            order.paidDigital = paidDigital;
            order.paymentMethod = paymentMethod;
            order.updatedAt = new Date().toISOString();
        }
    },

    async updateOrderItemsAndProfit(orderId: string, items: Order['items'], profit: number) {
        await delay(100);
        const order = ORDERS.find(o => o.id === orderId);
        if (order) {
            order.items = items;
            order.profit = profit;
            order.updatedAt = new Date().toISOString();
        }
    },

    async getBanners() {
        await delay(50);
        return [...BANNERS].sort((a, b) => (a.order || 0) - (b.order || 0));
    },

    async saveBanner(banner: Banner) {
        await delay(100);
        const index = BANNERS.findIndex(b => b.id === banner.id);
        if (index !== -1) {
            BANNERS[index] = { ...banner };
        } else {
            BANNERS.push(banner);
        }
    },

    async deleteBanner(id: string) {
        await delay(100);
        BANNERS = BANNERS.filter(b => b.id !== id);
    },

    async getPrintSupplies() {
        await delay(50);
        return PRINT_SUPPLIES.map(s => ({ ...s }));
    },

    async savePrintSupplies(supplies: PrintSupply[]) {
        await delay(100);
        PRINT_SUPPLIES = supplies.map(s => ({ ...s }));
    },

    async getPrintRates() {
        await delay(50);
        return PRINT_RATES.map(r => ({ ...r }));
    },

    async savePrintRates(rates: PrintRate[]) {
        await delay(100);
        PRINT_RATES = rates.map(r => ({ ...r }));
    },

    async getCashMovements() {
        await delay(50);
        return CASH_MOVEMENTS.map(m => ({ ...m }));
    },

    async addCashMovement(movement: CashMovement) {
        await delay(50);
        CASH_MOVEMENTS.push({ ...movement });
    },

    async deleteCashMovement(id: string) {
        await delay(50);
        CASH_MOVEMENTS = CASH_MOVEMENTS.filter(m => m.id !== id);
    }
};
