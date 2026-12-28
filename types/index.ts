export type Role = 'GUEST' | 'PENDING' | 'CLIENT' | 'ADMIN';

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    stock: number;
    category: string;
    imageUrl: string;
    images?: string[]; // Extra images list
    details?: string;   // Extended product details
    active: boolean; // Si el producto se muestra o no
    cost: number; // Costo de compra (Col J en Sheets)
    tag?: string; // Etiqueta destacada: Oferta, Nuevo, Destacado, etc. (Col K en Sheets)
}

export interface User {
    id: string;
    email: string;
    name: string;
    role: Role;
    balance: number; // Current account balance/credit
    approved: boolean; // Needs admin approval to see prices/buy
    createdAt: string;
    address?: string; // New field
    phone?: string;   // New field
    password?: string; // Store password (for demo purposes)
}

export type OrderStatus = 'PENDING' | 'PREPARED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
    productId: string;
    productName: string; // Snapshot layout display
    quantity: number;
    priceAtPurchase: number;
    costAtPurchase: number; // Snapshot of cost at time of sale
}

export interface Order {
    id: string;
    userId: string;
    userEmail: string; // Redundancia útil para sheets
    items: OrderItem[];
    total: number;
    profit: number; // Total profit of the order (Total - Costs)
    status: OrderStatus;
    createdAt: string;
    updatedAt: string;
}

export interface Banner {
    id: string;
    imageUrl: string;
    title?: string;
    description?: string;
    link?: string;
    buttonText?: string;
    active: boolean;
    order?: number;
    createdAt?: string;
}

export type PrintSupplyType = 'INK' | 'PAPER';
export type InkColor = 'BLACK' | 'CYAN' | 'MAGENTA' | 'YELLOW' | '';

export interface PrintSupply {
    id: string;
    type: PrintSupplyType;
    inkColor?: InkColor;
    name: string;
    packCost: number;      // Costo de compra de la botella / resma / pack
    unitsPerPack: number;  // Cantidad de hojas por resma/pack (1 para tintas)
    saleMarkup: number;    // % de ganancia para venta directa del insumo (ej: 70)
    packProductId?: string; // ID en hoja Productos para la resma / pack / botella
    unitProductId?: string; // ID en hoja Productos para venta por hoja suelta
    sellUnit?: boolean;     // Si también se vende por hoja suelta
    active: boolean;
}

export type PrintInkMode = 'BW' | 'COLOR' | 'PHOTO_CMYK';

export interface PrintRate {
    id: string;
    group: string;              // 'L14150 A3' | 'L3210' | 'L4260' | 'PAPELES ESPECIALES'
    name: string;
    paperSupplyId: string;      // ID del PrintSupply (PAPER)
    inkMode: PrintInkMode;
    bwYield: number;            // Copias por botella 70ml negra
    colorYield: number;         // Copias por juego CMY (o CMYK en PHOTO_CMYK)
    blackInColorRatio: number;  // 0.25 para COLOR, 0 para BW, 1 para PHOTO_CMYK
    sides: number;              // 1 o 2 (simple / doble faz)
    coverageMultiplier: number; // 1 (común 5%) o 20 (pleno 100%)
    marginX1: number | null;
    marginX10: number | null;
    marginX50: number | null;
    marginX130: number | null;
    active: boolean;
}

export interface DatabaseAdapter {
    // Products
    getProducts(): Promise<Product[]>;
    getProduct(id: string): Promise<Product | null>;
    updateStock(productId: string, delta: number): Promise<boolean>;
    createProduct(product: Product): Promise<void>;
    updateProduct(product: Product): Promise<void>;
    deleteProduct(id: string): Promise<void>;

    // Users
    getUsers(): Promise<User[]>;
    getUserByEmail(email: string): Promise<User | null>;
    createUser(user: User): Promise<void>;
    updateUser(user: User): Promise<void>;
    updateUserBalance(userId: string, delta: number): Promise<void>;
    toggleUserApproval(userId: string, approved: boolean): Promise<void>;

    // Orders
    getOrders(): Promise<Order[]>;
    getOrdersByUser(userId: string): Promise<Order[]>;
    createOrder(order: Order): Promise<string>; // Returns ID
    updateOrderStatus(orderId: string, status: Order['status']): Promise<void>;

    // Banners
    getBanners(): Promise<Banner[]>;
    saveBanner(banner: Banner): Promise<void>;
    deleteBanner(id: string): Promise<void>;

    // Printing (Tintas, Hojas y Tarifas de Impresión)
    getPrintSupplies(): Promise<PrintSupply[]>;
    savePrintSupplies(supplies: PrintSupply[]): Promise<void>;
    getPrintRates(): Promise<PrintRate[]>;
    savePrintRates(rates: PrintRate[]): Promise<void>;
}
