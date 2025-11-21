
export interface MenuItem {
  id: string;
  category: string;
  name: string;
  description: string;
  price: number;
  available: boolean;
  variations?: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
  notes?: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone?: string;
  orderType?: 'dine-in' | 'pickup' | 'delivery';
  deliveryAddress?: string;
  tableNumber?: string;
  items: CartItem[];
  total: number;
  // Updated status to support fulfillment workflow
  status: 'pending' | 'confirmed' | 'picking' | 'packing' | 'shipped' | 'completed' | 'rejected' | 'returned';
  timestamp: Date;
  paymentMethod?: 'cash' | 'card' | 'online' | 'terminal';
  paymentLink?: string;
  source?: 'Web' | 'WhatsApp' | 'POS';
  trackingNumber?: string;
  deliveryAgentId?: string; // New field for assigning agents
}

export interface ActivityLog {
  id: string;
  timestamp: Date;
  actor: 'User' | 'Bot' | 'System' | 'Kitchen' | 'Admin' | 'Staff' | 'Warehouse';
  action: string;
  details: string;
  platform: 'Web' | 'WhatsApp' | 'Internal' | 'POS';
  relatedId?: string; // For joining logs with Orders or Customers
}

export enum MessageSender {
  USER = 'user',
  BOT = 'bot',
  SYSTEM = 'system'
}

export interface TemplateButton {
  type: 'reply' | 'url' | 'phone';
  title: string;
  payload?: string;
}

export interface MessageTemplate {
  header?: {
    type: 'image' | 'text';
    content: string;
  };
  body: string;
  footer?: string;
  buttons?: TemplateButton[];
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: MessageSender;
  timestamp: Date;
  isError?: boolean;
  type?: 'text' | 'template';
  templateData?: MessageTemplate;
}

export enum AppMode {
  DASHBOARD = 'dashboard',
  WEB_CHAT = 'web',
  WHATSAPP = 'whatsapp',
  ADMIN_SHEETS = 'admin_sheets',
  POS = 'pos',
  SUPPORT = 'support'
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: Date;
  platform: 'Web' | 'WhatsApp' | 'POS';
}

// --- TRACEABILITY TYPES ---
export interface TraceabilityDetail {
    id: string;
    number: string; // The Batch # or Serial #
    type: 'Batch' | 'Serial';
    quantity: number;
    expiryDate?: Date;
    manufactureDate?: Date;
    location?: string;
    status: 'Active' | 'Consumed' | 'Expired' | 'Sold' | 'Quarantined';
}

export interface InventoryItem {
  id: string;
  menuItemId?: string;
  name: string;
  sku: string;       // Stock Keeping Unit
  upc: string;       // Universal Product Code (for scanning)
  rfidTag?: string;  // Radio Frequency ID
  category: string;
  stock: number;
  minStock: number;  // Reorder point
  location: string;  // Warehouse A, Store, Kitchen
  cost: number;      // Cost per unit
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  lastUpdated: Date;
  lastAuditDate?: Date;
  supplierId?: string; // Link to supplier
  
  // New Traceability Fields
  trackingType: 'None' | 'Batch' | 'Serial';
  traceabilityEntries?: TraceabilityDetail[];
}

export interface ChatLogEntry {
  id: string;
  sessionId: string;
  timestamp: Date;
  sender: 'User' | 'Bot';
  message: string;
  platform: 'Web' | 'WhatsApp';
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Manager' | 'Staff' | 'Kitchen' | 'Warehouse';
  status: 'Active' | 'Inactive';
  lastLogin?: Date;
}

// --- NEW PROCUREMENT TYPES ---

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  rating: number; // 1-5
}

export interface PurchaseOrderItem {
  inventoryItemId: string;
  name: string;
  quantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  items: PurchaseOrderItem[];
  totalCost: number;
  status: 'Draft' | 'Ordered' | 'Received' | 'Cancelled';
  orderDate: Date;
  expectedDeliveryDate?: Date;
  receivedDate?: Date;
}

// --- DELIVERY AGENT TYPES ---
export interface DeliveryAgent {
  id: string;
  name: string;
  phone: string;
  vehicleType: 'Bike' | 'Scooter' | 'Car' | 'Van';
  status: 'Available' | 'Busy' | 'Offline';
  activeOrderId?: string;
  currentLocation?: { lat: number, lng: number }; // GPS Coordinates
}

// --- SYSTEM SETTINGS ---
export interface SystemSettings {
    brandName: string;
    logoUrl: string;
    primaryColor: string;
    secondaryColor: string;
    // New fields for background customization
    homeBackgroundUrl: string;
    homeBackgroundType: 'image' | 'video';
}

// --- AUTOMATION RULES ---
export interface AutomationRule {
    id: string;
    name: string;
    description: string;
    type: 'procurement' | 'fulfillment' | 'notification';
    isEnabled: boolean;
    lastRun?: Date;
    trigger: 'low_stock' | 'order_shipped' | 'order_placed';
}

// --- CONTENT TYPES ---
export interface FAQItem {
    id: string;
    question: string;
    answer: string;
}
