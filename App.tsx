
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AppMode, CartItem, ChatMessage, MenuItem, MessageSender, ActivityLog, Order, Customer, InventoryItem, ChatLogEntry, User, Supplier, PurchaseOrder, PurchaseOrderItem, DeliveryAgent, SystemSettings, AutomationRule, TraceabilityDetail, FAQItem } from './types';
import { fetchMenuFromSheet, submitOrderToSheet, importSystemFromSheet } from './services/sheetService';
import { GeminiService } from './services/geminiService';
import { ChatWidget } from './components/ChatWidget';
import { MenuGrid } from './components/MenuGrid';
import { OrderSummary } from './components/OrderSummary';
import { AdminSheets } from './components/AdminSheets';
import { POSInterface } from './components/POSInterface';
import { SupportPage } from './components/SupportPage';
import { DEMO_SHEET_URL } from './constants';

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.DASHBOARD);
  const [showCart, setShowCart] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null); 
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success'|'info'} | null>(null);
  
  // Navigation & Search State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');

  // --- Configuration State ---
  const [currencyConfig, setCurrencyConfig] = useState({ locale: 'en-US', currency: 'USD' });
  
  // New System Settings State
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
      brandName: "STANLEYS",
      logoUrl: "", 
      primaryColor: "#c5a059",
      secondaryColor: "#1a1a1a",
      homeBackgroundUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=2574&auto=format&fit=crop",
      homeBackgroundType: 'image'
  });

  // --- Simulated Backend Database State ---
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [ordersDb, setOrdersDb] = useState<Order[]>([]);
  const [customersDb, setCustomersDb] = useState<Customer[]>([]);
  const [inventoryDb, setInventoryDb] = useState<InventoryItem[]>([]);
  const [chatHistoryDb, setChatHistoryDb] = useState<ChatLogEntry[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  
  const [suppliersDb, setSuppliersDb] = useState<Supplier[]>([
      { id: 'sup-1', name: 'Fresh Farms Ltd', contactPerson: 'Alice Green', email: 'alice@freshfarms.com', phone: '555-0101', leadTimeDays: 2, rating: 4.8 },
      { id: 'sup-2', name: 'Global Foods Inc', contactPerson: 'Bob White', email: 'orders@globalfoods.com', phone: '555-0202', leadTimeDays: 5, rating: 4.2 },
      { id: 'sup-3', name: 'Metro Packaging', contactPerson: 'Charlie Brown', email: 'charlie@metropack.com', phone: '555-0303', leadTimeDays: 1, rating: 5.0 },
  ]);
  const [purchaseOrdersDb, setPurchaseOrdersDb] = useState<PurchaseOrder[]>([]);
    const [invoicesDb, setInvoicesDb] = useState<any[]>([]);

  const [deliveryAgentsDb, setDeliveryAgentsDb] = useState<DeliveryAgent[]>([
      { id: 'ag-1', name: 'Rider Alex', phone: '+971 501234567', vehicleType: 'Bike', status: 'Available', currentLocation: { lat: 25.276987, lng: 55.296249 } },
      { id: 'ag-2', name: 'Driver Sam', phone: '+971 507654321', vehicleType: 'Car', status: 'Busy', activeOrderId: 'ORD-123', currentLocation: { lat: 25.2048, lng: 55.2708 } },
      { id: 'ag-3', name: 'Rider Ben', phone: '+971 509876543', vehicleType: 'Scooter', status: 'Offline', currentLocation: { lat: 25.1972, lng: 55.2744 } },
  ]);

  const [faqsDb, setFaqsDb] = useState<FAQItem[]>([
    { id: 'faq-1', question: 'How do I track my order?', answer: 'Once your order is confirmed, you will receive a tracking link via SMS or Email. You can also ask our Chatbot "Where is my order?" for real-time updates.' },
    { id: 'faq-2', question: 'Do you offer vegetarian or vegan options?', answer: 'Yes! We have a wide range of vegetarian and vegan dishes. Look for the (V) or (VG) symbols on our menu.' },
    { id: 'faq-3', question: 'What are your opening hours?', answer: 'We are open daily from 8:00 AM to 11:00 PM. Breakfast is served until 11:00 AM.' },
    { id: 'faq-4', question: 'Can I book a table online?', answer: 'Currently, we operate on a first-come, first-served basis for small groups. For parties larger than 6, please contact us directly.' },
  ]);

  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([
      { id: 'rule-1', name: 'Auto-Restock Low Inventory', description: 'Automatically create Draft POs when items fall below min stock.', type: 'procurement', trigger: 'low_stock', isEnabled: false },
      { id: 'rule-2', name: 'Auto-Invoice on Shipment', description: 'Generate and email invoice when order status moves to Shipped.', type: 'fulfillment', trigger: 'order_shipped', isEnabled: true },
      { id: 'rule-3', name: 'Notify Kitchen on High Value', description: 'Alert kitchen for orders over $100.', type: 'notification', trigger: 'order_placed', isEnabled: true },
  ]);

  // User Data for Access Control
  const [usersDb, setUsersDb] = useState<User[]>([
      { id: 'u1', name: 'Admin User', email: 'admin@stanleys.com', role: 'Admin', status: 'Active' },
      { id: 'u2', name: 'Manager Jane', email: 'manager@stanleys.com', role: 'Manager', status: 'Active' },
      { id: 'u3', name: 'Staff John', email: 'staff@stanleys.com', role: 'Staff', status: 'Active' },
      { id: 'u4', name: 'Chef Mike', email: 'chef@stanleys.com', role: 'Kitchen', status: 'Active' },
      { id: 'u5', name: 'Warehouse Tom', email: 'warehouse@stanleys.com', role: 'Warehouse', status: 'Active' },
      // Specific Admin user requested
      { id: 'u6', name: 'System Admin', email: 'admin@admin', role: 'Admin', status: 'Active' }
  ]);
  
  const [currentSheetUrl, setCurrentSheetUrl] = useState(DEMO_SHEET_URL);
  
  // --- Frontend Session State ---
  const [cart, setCart] = useState<CartItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', text: `Welcome to ${systemSettings.brandName}! 🍔 I can help you order from our delicious menu. What are you in the mood for?`, sender: MessageSender.BOT, timestamp: new Date() }
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  // --- Refs for Stable Access in Closures ---
  const menuRef = useRef(menu);
  const cartRef = useRef(cart);
  
  useEffect(() => { menuRef.current = menu; }, [menu]);
  useEffect(() => { cartRef.current = cart; }, [cart]);

  // Access Control Effect
  useEffect(() => {
      if (!currentUser && (mode === AppMode.POS || mode === AppMode.ADMIN_SHEETS)) {
          setMode(AppMode.DASHBOARD);
      }
  }, [currentUser, mode]);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Filter Menu based on Global Search
  const displayedMenu = useMemo(() => {
      if (!globalSearchTerm) return menu;
      const lowerTerm = globalSearchTerm.toLowerCase();
      return menu.filter(item => 
          item.name.toLowerCase().includes(lowerTerm) || 
          item.category.toLowerCase().includes(lowerTerm) ||
          item.description.toLowerCase().includes(lowerTerm)
      );
  }, [menu, globalSearchTerm]);

  const handleGlobalSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
      setGlobalSearchTerm(e.target.value);
      if (mode !== AppMode.DASHBOARD) {
          setMode(AppMode.DASHBOARD);
      }
      // Scroll to menu if on dashboard
      if (mode === AppMode.DASHBOARD) {
          document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
      }
  };

  const pendingOrdersCount = ordersDb.filter(o => o.status === 'pending').length;

  // --- Initialization ---
  useEffect(() => {
    const init = async () => {
        const menuItems = await fetchMenuFromSheet(currentSheetUrl);
        setMenu(menuItems);
        
        const locations = ['Main Warehouse', 'Kitchen Storage', 'Front Counter', 'Cold Store'];
        const inv = menuItems.map((m, idx) => {
            const stock = Math.floor(Math.random() * 50) + 2;
            
            let trackingType: 'None' | 'Batch' | 'Serial' = 'None';
            let traceabilityEntries: TraceabilityDetail[] = [];

            if (idx % 3 === 0) {
                trackingType = 'Batch';
                traceabilityEntries.push({
                    id: `batch-${idx}-1`,
                    number: `LOT-${new Date().getFullYear()}-${100+idx}`,
                    type: 'Batch',
                    quantity: stock,
                    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                    status: 'Active'
                });
            } else if (idx % 5 === 0) {
                trackingType = 'Serial';
                for (let i = 0; i < Math.min(stock, 5); i++) {
                     traceabilityEntries.push({
                        id: `sn-${idx}-${i}`,
                        number: `SN-${10000 + idx + i}`,
                        type: 'Serial',
                        quantity: 1,
                        status: 'Active'
                    });
                }
            }

            return {
                id: `inv-${m.id}`,
                menuItemId: m.id,
                name: m.name,
                category: m.category,
                sku: `SKU-${1000 + idx}`,
                upc: `890${Math.floor(100000000 + Math.random() * 900000000)}`,
                rfidTag: idx % 2 === 0 ? `RFID-${Math.random().toString(36).substring(7).toUpperCase()}` : undefined,
                stock: stock,
                minStock: 10,
                location: locations[Math.floor(Math.random() * locations.length)],
                cost: parseFloat((m.price * 0.4).toFixed(2)),
                status: stock === 0 ? 'Out of Stock' : stock < 10 ? 'Low Stock' : 'In Stock',
                lastUpdated: new Date(),
                lastAuditDate: new Date(Date.now() - Math.floor(Math.random() * 1000000000)),
                supplierId: `sup-${(idx % 3) + 1}`,
                trackingType,
                traceabilityEntries
            } as InventoryItem;
        });
        setInventoryDb(inv);
    };
    init();
  }, [currentSheetUrl]);

  // ... (Service Logic Handlers) ...
  const handleSearchMenu = (query: string) => {
      const term = query.toLowerCase().trim();
      if (term.includes('menu') || term.length < 2) {
          const categories = Array.from(new Set(menuRef.current.map(i => i.category)));
          return categories.map(c => ({ category: c, description: `View all ${c}` }));
      }
      const matches = menuRef.current.filter(item => 
          item.name.toLowerCase().includes(term) || 
          item.category.toLowerCase().includes(term) ||
          item.description.toLowerCase().includes(term)
      );
      if (matches.length === 0) return "No matching items found in the spreadsheet.";
      return matches.map(i => ({
          name: i.name,
          category: i.category,
          price: i.price,
          description: i.description,
          available: i.available,
          variations: i.variations
      }));
  };
  
  const handleAddToOrder = (item: MenuItem | string, qty: number = 1, notes: string = "") => {
    let menuItem: MenuItem | undefined;
    if (typeof item === 'string') {
        const lowerName = item.toLowerCase();
        menuItem = menuRef.current.find(m => m.name.toLowerCase().includes(lowerName));
        if (!menuItem) menuItem = menuRef.current.find(m => m.name.toLowerCase().includes(lowerName) || m.category.toLowerCase().includes(lowerName));
    } else {
        menuItem = item;
    }
    if (!menuItem) return `Sorry, I couldn't find "${item}" on the menu.`;
    if (!menuItem.available) return `Sorry, ${menuItem.name} is currently sold out.`;

    setCart(prev => {
        const existing = prev.find(i => i.id === menuItem!.id && i.notes === notes);
        if (existing) {
            return prev.map(i => i.id === menuItem!.id && i.notes === notes ? { ...i, quantity: i.quantity + qty } : i);
        }
        return [...prev, { ...menuItem!, quantity: qty, notes }];
    });
    return `Added ${qty}x ${menuItem.name} to your order.`;
  };

  const handleRemoveFromOrder = (itemName: string) => {
    const lowerName = itemName.toLowerCase();
    const itemIndex = cartRef.current.findIndex(i => i.name.toLowerCase().includes(lowerName));
    if (itemIndex === -1) return `I couldn't find ${itemName} in your cart.`;
    const removedItem = cartRef.current[itemIndex];
    setCart(prev => prev.filter((_, idx) => idx !== itemIndex));
    return `Removed ${removedItem.name} from your order.`;
  };

  const handleGetOrderSummary = () => {
    if (cartRef.current.length === 0) return "Your cart is currently empty.";
    const itemsList = cartRef.current.map(i => `${i.quantity}x ${i.name} ($${(i.price * i.quantity).toFixed(2)})`).join(', ');
    const total = cartRef.current.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    return `You have: ${itemsList}. Total: $${total.toFixed(2)}. Ready to checkout?`;
  };

  const geminiCallbacks = useMemo(() => ({
    getMenu: () => menuRef.current,
    searchMenu: (query: string) => handleSearchMenu(query),
    addToOrder: (name: string, qty: number, notes?: string) => handleAddToOrder(name, qty, notes),
    removeFromOrder: (name: string) => handleRemoveFromOrder(name),
    getOrderSummary: () => handleGetOrderSummary()
  }), []);

  const geminiService = useMemo(() => new GeminiService(geminiCallbacks, menu), [menu, geminiCallbacks]);

  const runAutomations = (trigger: 'low_stock' | 'order_shipped' | 'order_placed', payload?: any) => {
    const rules = automationRules.filter(r => r.isEnabled && r.trigger === trigger);
    if (rules.length === 0) return;
    const newLogs: ActivityLog[] = [];

    rules.forEach(rule => {
        if (rule.id === 'rule-1' && trigger === 'low_stock' && payload?.updatedInventory) {
            const lowStockItems: InventoryItem[] = payload.updatedInventory.filter((i: InventoryItem) => i.stock < i.minStock);
            const itemsBySupplier: Record<string, PurchaseOrderItem[]> = {};
            
            lowStockItems.forEach(item => {
                if (!item.supplierId) return;
                const pendingPO = purchaseOrdersDb.find(po => 
                    po.supplierId === item.supplierId && 
                    po.status !== 'Received' && 
                    po.status !== 'Cancelled' &&
                    po.items.some(pi => pi.inventoryItemId === item.id)
                );

                if (!pendingPO) {
                    if (!itemsBySupplier[item.supplierId]) itemsBySupplier[item.supplierId] = [];
                    itemsBySupplier[item.supplierId].push({
                        inventoryItemId: item.id,
                        name: item.name,
                        quantity: item.minStock * 3, 
                        unitCost: item.cost
                    });
                }
            });

            Object.keys(itemsBySupplier).forEach(supplierId => {
                const items = itemsBySupplier[supplierId];
                const supplier = suppliersDb.find(s => s.id === supplierId);
                const newPO: PurchaseOrder = {
                    id: `PO-AUTO-${Date.now()}-${Math.floor(Math.random()*100)}`,
                    supplierId,
                    items,
                    totalCost: items.reduce((sum, i) => sum + (i.quantity * i.unitCost), 0),
                    status: 'Draft',
                    orderDate: new Date()
                };
                setPurchaseOrdersDb(prev => [newPO, ...prev]);
                newLogs.push({
                    id: `log-${Date.now()}`, timestamp: new Date(), actor: 'System', 
                    action: 'Automation Executed', 
                    details: `Rule '${rule.name}': Created Draft PO ${newPO.id} for ${supplier?.name}`,
                    platform: 'Internal'
                });
                setNotification({ type: 'info', message: `🤖 Automation: Draft PO created for ${supplier?.name}` });
            });
        }

        if (rule.id === 'rule-2' && trigger === 'order_shipped' && payload?.orderId) {
            newLogs.push({
                id: `log-${Date.now()}`, timestamp: new Date(), actor: 'System', 
                action: 'Automation Executed', 
                details: `Rule '${rule.name}': Generated Invoice #INV-${payload.orderId.slice(-5)} and emailed customer.`,
                platform: 'Internal',
                relatedId: payload.orderId
            });
            setNotification({ type: 'success', message: `🤖 Automation: Invoice sent for Order #${payload.orderId.slice(-5)}` });
        }
    });

    if (newLogs.length > 0) {
        setActivityLogs(prev => [...newLogs, ...prev]);
        setAutomationRules(prev => prev.map(r => rules.find(rule => rule.id === r.id) ? { ...r, lastRun: new Date() } : r));
    }
  };

  const handleSendMessage = async (text: string) => {
    const newUserMsg: ChatMessage = {
        id: Date.now().toString(),
        text,
        sender: MessageSender.USER,
        timestamp: new Date()
    };
    setMessages(prev => [...prev, newUserMsg]);
    setIsChatLoading(true);

    try {
        const responseText = await geminiService.sendMessage(text);
        const newBotMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            text: responseText,
            sender: MessageSender.BOT,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, newBotMsg]);
        setChatHistoryDb(prev => [...prev, {
            id: Date.now().toString(),
            sessionId: 'web-session-1',
            timestamp: new Date(),
            sender: 'User',
            message: text,
            platform: 'Web'
        }, {
            id: (Date.now() + 1).toString(),
            sessionId: 'web-session-1',
            timestamp: new Date(),
            sender: 'Bot',
            message: responseText,
            platform: 'Web'
        }]);
    } catch (error) {
        console.error("Chat Error:", error);
        const errorMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            text: "Sorry, I'm having trouble connecting right now.",
            sender: MessageSender.BOT,
            timestamp: new Date(),
            isError: true
        };
        setMessages(prev => [...prev, errorMsg]);
    } finally {
        setIsChatLoading(false);
    }
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: any) => {
      setOrdersDb(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      if (newStatus === 'returned') {
          const order = ordersDb.find(o => o.id === orderId);
          if (order) {
              const newInv = [...inventoryDb];
              order.items.forEach(item => {
                  const invItem = newInv.find(i => i.menuItemId === item.id);
                  if (invItem) {
                      invItem.stock += item.quantity;
                      invItem.status = invItem.stock < invItem.minStock ? 'Low Stock' : 'In Stock';
                  }
              });
              setInventoryDb(newInv);
          }
      }
      if (newStatus === 'shipped') {
          runAutomations('order_shipped', { orderId });
      }
      const log: ActivityLog = {
          id: `log-${Date.now()}`,
          timestamp: new Date(),
          actor: currentUser?.role || 'Admin',
          action: `Order ${newStatus}`,
          details: `Order ${orderId} was updated to ${newStatus}`,
          platform: 'Internal',
          relatedId: orderId
      };
      setActivityLogs(prev => [log, ...prev]);
      
      // Notification logic for order approval (Confirmed status)
      if (newStatus === 'confirmed') {
          setNotification({ message: `Customer Notification: Your Order #${orderId.slice(-4)} has been APPROVED!`, type: 'success' });
      }
  };

  const handleCheckout = async (details: any) => {
    const isPos = mode === AppMode.POS;
    const orderId = `ORD-${Date.now()}`;
    const mockPaymentLink = !isPos ? `https://checkout.stanleys.com/pay/${orderId}?amt=${cart.reduce((sum, i) => sum + (i.price * i.quantity), 0).toFixed(2)}` : undefined;

    const newOrder: Order = {
        id: orderId,
        customerName: details.name,
        customerPhone: details.phone,
        orderType: details.type,
        deliveryAddress: details.type === 'delivery' ? details.location : undefined,
        tableNumber: details.type === 'dine-in' ? details.location : undefined,
        items: [...cart],
        total: cart.reduce((sum, i) => sum + (i.price * i.quantity), 0),
        status: isPos ? 'confirmed' : 'pending',
        timestamp: new Date(),
        paymentMethod: details.paymentMethod || 'card',
        paymentLink: mockPaymentLink,
        source: isPos ? 'POS' : 'Web'
    };

    setOrdersDb(prev => [...prev, newOrder]);
    setCart([]); 
    setShowCart(false); 
    
    const newInv = [...inventoryDb];
    newOrder.items.forEach(item => {
        const invItem = newInv.find(i => i.menuItemId === item.id);
        if (invItem) {
            invItem.stock = Math.max(0, invItem.stock - item.quantity);
            if (invItem.stock === 0) invItem.status = 'Out of Stock';
            else if (invItem.stock < invItem.minStock) invItem.status = 'Low Stock';
        }
    });
    setInventoryDb(newInv);
    runAutomations('low_stock', { updatedInventory: newInv });

    const log: ActivityLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date(),
        actor: isPos ? 'Staff' : 'User',
        action: 'Order Placed',
        details: `Order ${newOrder.id} placed ($${newOrder.total.toFixed(2)})`,
        platform: isPos ? 'POS' : 'Web',
        relatedId: newOrder.id
    };
    setActivityLogs(prev => [log, ...prev]);

    submitOrderToSheet(newOrder);
    try {
        const resp = await submitOrderToSheet(newOrder);
        if (resp && resp.invoiceId) {
            setNotification({ type: 'success', message: `Invoice ${resp.invoiceId} generated.` });
            // Refresh invoices from backend
            const invResp = await fetch('/api/invoices');
            if (invResp.ok) setInvoicesDb(await invResp.json());
        }
    } catch (e) {
        console.warn('Failed to submit order to backend', e);
    }
    
    if (isPos) {
        alert(`Order Placed Successfully! ID: ${newOrder.id}`);
    } else {
        setNotification({ message: `New Pending Order #${newOrder.id.slice(-4)} requires approval.`, type: 'info' });
        alert(`Order placed! Payment Link: ${mockPaymentLink}`);
    }
  };

  const handleSyncMenu = async (url: string) => {
      setCurrentSheetUrl(url);
  };

  const handleImportData = async () => {
      try {
          // Call backend import using currentSheetUrl
          const resp = await fetch('/api/import', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sheetUrl: currentSheetUrl })
          });
          if (!resp.ok) {
              setNotification({ type: 'info', message: 'Import failed or returned no data.' });
              return;
          }
          const json = await resp.json();
          const count = json.imported || json.importedRows || 0;
          // Refresh backend data
          await refreshFromBackend();
          setNotification({ type: 'success', message: `Imported ${count} rows from sheet.` });
      } catch (e) {
          console.error('Import error', e);
          setNotification({ type: 'info', message: 'Import failed. Check server logs.' });
      }
  };

  const refreshFromBackend = async () => {
      try {
          const [menuResp, invResp, ordersResp, invoicesResp] = await Promise.all([
              fetch('/api/menu'),
              fetch('/api/inventory'),
              fetch('/api/orders'),
              fetch('/api/invoices')
          ]);
          if (menuResp.ok) setMenu(await menuResp.json());
          if (invResp.ok) setInventoryDb(await invResp.json());
          if (ordersResp.ok) setOrdersDb(await ordersResp.json());
          if (invoicesResp.ok) setInvoicesDb(await invoicesResp.json());
      } catch (e) {
          console.warn('Failed to refresh from backend', e);
      }
  };

  const toggleAdminMode = () => {
      if (currentUser) {
          setCurrentUser(null);
          setMode(AppMode.DASHBOARD);
          setIsMobileMenuOpen(false);
          setNotification({ type: 'info', message: 'Logged out successfully.' });
      } else {
          setIsMobileMenuOpen(false);
          setShowLoginModal(true);
      }
  };
  
  const handleLoginSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const email = (form.elements.namedItem('email') as HTMLInputElement).value;
      const password = (form.elements.namedItem('password') as HTMLInputElement).value;
      
      if (email === 'admin@admin') {
          if (password === 'Admin123') {
              const adminUser = usersDb.find(u => u.email === 'admin@admin');
              if (adminUser) {
                  setCurrentUser(adminUser);
                  setShowLoginModal(false);
                  setNotification({ type: 'success', message: `Welcome, ${adminUser.name} (${adminUser.role})` });
                  return;
              }
          } else {
              alert("Incorrect Password for admin@admin.");
              return;
          }
      }

      const user = usersDb.find(u => u.email.toLowerCase() === email.toLowerCase());

      if (user && user.email !== 'admin@admin') {
          setCurrentUser(user);
          setShowLoginModal(false);
          setNotification({ type: 'success', message: `Welcome, ${user.name} (${user.role})` });
      } else if (!user) {
          alert("User not found. Try 'admin@stanleys.com', 'manager@stanleys.com', 'staff@stanleys.com' or 'chef@stanleys.com'");
      }
  };

  const handleAdminCreateOrder = (orderData: Partial<Order>) => {
      alert("Manual order creation simplified for this demo.");
  };

  const handleCreatePO = (newPO: PurchaseOrder) => {
      setPurchaseOrdersDb(prev => [newPO, ...prev]);
      setNotification({ type: 'success', message: `PO #${newPO.id} Sent to Supplier` });
  };

  const handleReceivePO = (poId: string) => {
      const po = purchaseOrdersDb.find(p => p.id === poId);
      if (!po || po.status === 'Received') return;

      const updatedPOs = purchaseOrdersDb.map(p => 
          p.id === poId ? { ...p, status: 'Received', receivedDate: new Date() } : p
      );
      setPurchaseOrdersDb(updatedPOs as PurchaseOrder[]);

      const newInv = [...inventoryDb];
      po.items.forEach(poItem => {
          const invItem = newInv.find(i => i.id === poItem.inventoryItemId);
          if (invItem) {
              invItem.stock += poItem.quantity;
              invItem.cost = poItem.unitCost;
              invItem.lastUpdated = new Date();
              invItem.status = invItem.stock < invItem.minStock ? 'Low Stock' : 'In Stock';
              
              if (invItem.trackingType === 'Batch') {
                  if (!invItem.traceabilityEntries) invItem.traceabilityEntries = [];
                  invItem.traceabilityEntries.push({
                      id: `batch-${Date.now()}`,
                      number: `LOT-${new Date().getFullYear()}-${Math.floor(Math.random()*10000)}`,
                      type: 'Batch',
                      quantity: poItem.quantity,
                      receivedDate: new Date(),
                      status: 'Active'
                  } as any);
              }
          }
      });
      setInventoryDb(newInv);
      setNotification({ type: 'success', message: `Stock Received for PO #${poId}` });
  };

  const handleCreateDeliveryAgent = (agent: DeliveryAgent) => {
      setDeliveryAgentsDb(prev => [...prev, agent]);
      setNotification({ type: 'success', message: 'New Delivery Agent Added.' });
  };
  
  const handleUpdateDeliveryAgents = (agents: DeliveryAgent[]) => {
      setDeliveryAgentsDb(agents);
  };

  const handleAssignAgentToOrder = (orderId: string, agentId: string) => {
      setOrdersDb(prev => prev.map(o => o.id === orderId ? { ...o, deliveryAgentId: agentId, status: 'picking' } : o));
      setDeliveryAgentsDb(prev => prev.map(a => a.id === agentId ? { ...a, status: 'Busy', activeOrderId: orderId } : a));
      setNotification({ type: 'success', message: `Agent assigned to Order #${orderId.slice(-4)}` });
  };

  const handleUpdateFaqs = (newFaqs: FAQItem[]) => {
    setFaqsDb(newFaqs);
    setNotification({ type: 'success', message: 'FAQs Updated Successfully' });
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50 overflow-hidden font-sans">
      {notification && (
          <div className="fixed top-24 right-6 z-[100] animate-in slide-in-from-right duration-500 cursor-pointer" onClick={() => setNotification(null)}>
              <div className={`px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 border border-gray-700 max-w-md ${notification.type === 'success' ? 'bg-green-900 text-white' : 'bg-gray-900 text-white'}`}>
                  <div className={`${notification.type === 'success' ? 'bg-green-500' : 'bg-blue-500'} p-2 rounded-full animate-pulse`}>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-white">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                  </div>
                  <div>
                      <p className="font-bold text-sm">System Notification</p>
                      <p className="text-xs text-gray-300 leading-tight">{notification.message}</p>
                  </div>
              </div>
          </div>
      )}

      {/* --- NEW RESPONSIVE HEADER --- */}
      <nav className="flex-none h-20 bg-white border-b border-gray-200 shadow-sm z-30 sticky top-0">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between gap-4">
            
            {/* Logo Area */}
            <div className="flex items-center gap-2 cursor-pointer flex-shrink-0" onClick={() => setMode(AppMode.DASHBOARD)}>
                <div className="w-10 h-10 bg-brand-gold rounded-xl flex items-center justify-center shadow-lg transform rotate-3 overflow-hidden">
                        {systemSettings.logoUrl ? (
                            <img src={systemSettings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-2xl">🍔</span>
                        )}
                </div>
                <div className="hidden sm:block">
                    <h1 className="text-xl font-black tracking-tighter text-brand-dark leading-none">{systemSettings.brandName}</h1>
                    <p className="text-[9px] text-gray-500 font-bold tracking-widest uppercase">Gourmet Automation</p>
                </div>
            </div>

            {/* Search Bar - Center - Visible Desktop */}
            <div className="hidden md:flex flex-1 max-w-md mx-auto">
                <div className="relative w-full group">
                    <input 
                        type="text" 
                        placeholder="Search menu, items, categories..."
                        value={globalSearchTerm}
                        onChange={handleGlobalSearch}
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border border-transparent group-hover:bg-white focus:bg-white focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/20 rounded-full outline-none transition-all text-sm"
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 transform -translate-y-1/2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                    </svg>
                </div>
            </div>

            {/* Desktop Navigation Links & Actions */}
            <div className="hidden md:flex items-center gap-6">
                <div className="flex items-center gap-1">
                    <button 
                        onClick={() => { setMode(AppMode.DASHBOARD); setGlobalSearchTerm(''); }}
                        className={`px-3 py-2 rounded-lg text-sm font-bold transition-all ${mode === AppMode.DASHBOARD ? 'text-brand-dark bg-gray-100' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                        Home
                    </button>
                    <button 
                        onClick={() => { setMode(AppMode.DASHBOARD); setTimeout(() => document.getElementById('menu-section')?.scrollIntoView({behavior: 'smooth'}), 100); }}
                        className="px-3 py-2 rounded-lg text-sm font-bold text-gray-500 hover:text-gray-900 transition-all"
                    >
                        Menu
                    </button>
                    <button 
                        onClick={() => setMode(AppMode.SUPPORT)}
                        className={`px-3 py-2 rounded-lg text-sm font-bold transition-all ${mode === AppMode.SUPPORT ? 'text-brand-dark bg-gray-100' : 'text-gray-500 hover:text-gray-900'}`}
                    >
                        Support
                    </button>
                    {currentUser && (
                        <>
                            <button onClick={() => setMode(AppMode.POS)} className={`px-3 py-2 rounded-lg text-sm font-bold ${mode === AppMode.POS ? 'bg-gray-100' : 'text-gray-500 hover:text-gray-900'}`}>POS</button>
                            <button onClick={() => setMode(AppMode.ADMIN_SHEETS)} className={`px-3 py-2 rounded-lg text-sm font-bold relative ${mode === AppMode.ADMIN_SHEETS ? 'bg-gray-100' : 'text-gray-500 hover:text-gray-900'}`}>
                                Admin
                                {pendingOrdersCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
                            </button>
                        </>
                    )}
                </div>

                <div className="h-6 w-px bg-gray-300"></div>

                <div className="flex items-center gap-3">
                    <a href="tel:+971504291207" className="flex flex-col items-end leading-tight group">
                        <span className="text-[10px] font-bold text-gray-400 group-hover:text-brand-gold transition-colors">ORDER NOW</span>
                        <span className="text-sm font-bold text-gray-800">+971 50 429 1207</span>
                    </a>
                    
                    {mode === AppMode.DASHBOARD && (
                         <button 
                            onClick={() => setShowCart(true)}
                            className="relative p-2.5 bg-brand-dark text-white rounded-full hover:bg-gray-800 transition-colors shadow-md group"
                         >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 5c.07.286.074.58.012.864a2.25 2.25 0 01-1.832 1.829L4.946 16.88a2.25 2.25 0 01-2.186-1.724l-1.18-4.72m14.168-5.608a3.75 3.75 0 00-5.498-5.498m5.498 5.498l-3.5 3.5" />
                            </svg>
                            {cart.length > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm border-2 border-white">
                                    {cart.reduce((acc, item) => acc + item.quantity, 0)}
                                </span>
                            )}
                        </button>
                    )}

                     <button 
                        onClick={toggleAdminMode}
                        className="p-2 text-gray-400 hover:text-brand-dark transition-colors"
                        title={currentUser ? "Logout" : "Login"}
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Controls */}
            <div className="flex md:hidden items-center gap-4">
                {mode === AppMode.DASHBOARD && (
                    <button onClick={() => setShowCart(true)} className="relative text-gray-700">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 5c.07.286.074.58.012.864a2.25 2.25 0 01-1.832 1.829L4.946 16.88a2.25 2.25 0 01-2.186-1.724l-1.18-4.72m14.168-5.608a3.75 3.75 0 00-5.498-5.498m5.498 5.498l-3.5 3.5" />
                        </svg>
                        {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">{cart.reduce((a,b)=>a+b.quantity,0)}</span>}
                    </button>
                )}
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-gray-800 p-1">
                    {isMobileMenuOpen ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                        </svg>
                    )}
                </button>
            </div>
        </div>

        {/* Mobile Search Bar (Separate Row) */}
        <div className="md:hidden px-4 pb-3">
             <div className="relative w-full">
                <input 
                    type="text" 
                    placeholder="Search menu..."
                    value={globalSearchTerm}
                    onChange={handleGlobalSearch}
                    className="w-full pl-9 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-brand-gold/50 outline-none"
                />
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
            </div>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-gray-900/50 backdrop-blur-sm md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
              <div className="absolute right-0 top-0 bottom-0 w-64 bg-white shadow-2xl p-6 flex flex-col animate-in slide-in-from-right duration-300" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-8">
                      <span className="font-black text-xl text-brand-dark">Menu</span>
                      <button onClick={() => setIsMobileMenuOpen(false)} className="text-gray-500">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                      </button>
                  </div>
                  <div className="flex flex-col gap-4">
                      <button onClick={() => { setMode(AppMode.DASHBOARD); setIsMobileMenuOpen(false); }} className="text-left font-bold text-gray-700 hover:text-brand-gold text-lg">Home</button>
                      <button onClick={() => { setMode(AppMode.DASHBOARD); setIsMobileMenuOpen(false); setTimeout(() => document.getElementById('menu-section')?.scrollIntoView(), 100); }} className="text-left font-bold text-gray-700 hover:text-brand-gold text-lg">Full Menu</button>
                      <button onClick={() => { setMode(AppMode.SUPPORT); setIsMobileMenuOpen(false); }} className="text-left font-bold text-gray-700 hover:text-brand-gold text-lg">Support & FAQ</button>
                      {currentUser && (
                          <>
                            <div className="h-px bg-gray-100 my-2"></div>
                            <button onClick={() => { setMode(AppMode.POS); setIsMobileMenuOpen(false); }} className="text-left font-bold text-gray-700">POS System</button>
                            <button onClick={() => { setMode(AppMode.ADMIN_SHEETS); setIsMobileMenuOpen(false); }} className="text-left font-bold text-gray-700 flex items-center justify-between">
                                Admin Panel
                                {pendingOrdersCount > 0 && <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{pendingOrdersCount}</span>}
                            </button>
                          </>
                      )}
                  </div>
                  <div className="mt-auto pt-6 border-t border-gray-100">
                       <a href="tel:+971504291207" className="block w-full py-3 bg-brand-dark text-white text-center rounded-lg font-bold mb-3">
                          Call +971 50 429 1207
                       </a>
                       <button onClick={toggleAdminMode} className="block w-full py-3 border border-gray-200 text-gray-700 text-center rounded-lg font-bold hover:bg-gray-50">
                           {currentUser ? 'Logout' : 'Staff Login'}
                       </button>
                  </div>
              </div>
          </div>
      )}
      
      {showLoginModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in">
              <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
                  <div className="bg-brand-dark p-6 text-white text-center">
                      <h3 className="text-xl font-bold">System Access</h3>
                      <p className="text-xs text-gray-400 mt-1">Enter verified email for role-based access</p>
                  </div>
                  <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Email ID</label>
                          <input name="email" type="text" required className="w-full p-3 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-brand-gold outline-none" placeholder="admin@stanleys.com" />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Password</label>
                          <input name="password" type="password" className="w-full p-3 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-brand-gold outline-none" placeholder="Required for admin@admin" />
                      </div>
                      <div className="bg-blue-50 p-3 rounded text-xs text-blue-800 border border-blue-100 space-y-1">
                          <strong>Credentials:</strong>
                          <div className="grid grid-cols-1 gap-1 mt-1">
                              <span>admin@admin (Pass: Admin123)</span>
                              <span>manager@stanleys.com (No Pass)</span>
                              <span>staff@stanleys.com (No Pass)</span>
                          </div>
                      </div>
                      <button type="submit" className="w-full py-3 bg-brand-gold text-white font-bold rounded-lg hover:bg-[#b08d4b] shadow-lg active:scale-[0.98] transition-all mt-2">
                          Login
                      </button>
                  </form>
                  <div className="px-6 pb-6 text-center">
                      <button onClick={() => setShowLoginModal(false)} className="text-xs text-gray-400 hover:text-gray-600 underline">Cancel</button>
                  </div>
              </div>
          </div>
      )}

      <main className="flex-1 relative overflow-hidden">
         {mode === AppMode.DASHBOARD && (
             <div className="h-full overflow-y-auto bg-white scroll-smooth">
                {/* Only show hero section if NOT searching */}
                {!globalSearchTerm && (
                    <div className="relative h-[500px] w-full bg-gray-900 overflow-hidden">
                        {systemSettings.homeBackgroundType === 'video' ? (
                            <video 
                                autoPlay 
                                loop 
                                muted 
                                playsInline
                                className="absolute inset-0 w-full h-full object-cover opacity-60"
                            >
                                <source src={systemSettings.homeBackgroundUrl} type="video/mp4" />
                                Your browser does not support the video tag.
                            </video>
                        ) : (
                            <img 
                                src={systemSettings.homeBackgroundUrl}
                                alt="Cafe Ambience"
                                className="absolute inset-0 w-full h-full object-cover opacity-60"
                            />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent flex items-center">
                            <div className="max-w-7xl mx-auto px-6 w-full">
                                <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-10 duration-700">
                                    <span className="text-brand-gold font-bold tracking-widest uppercase mb-2 block">Welcome to {systemSettings.brandName}</span>
                                    <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight">
                                        for the <br/>
                                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-gold to-yellow-200">Good Taste</span>
                                    </h1>
                                    <div className="flex gap-4">
                                        <button onClick={() => document.getElementById('menu-section')?.scrollIntoView({behavior: 'smooth'})} className="bg-brand-gold text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-[#b08d4b] transition-all shadow-lg">Order Now</button>
                                        <button onClick={() => handleSendMessage("What do you recommend?")} className="bg-white/10 backdrop-blur-md border border-white/30 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-white hover:text-gray-900 transition-all">Ask AI Chef</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div id="menu-section" className="max-w-7xl mx-auto px-6 py-16">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-black text-gray-900 mb-4">
                            {globalSearchTerm ? `Search Results for "${globalSearchTerm}"` : "Our Menu"}
                        </h2>
                        <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
                            {globalSearchTerm ? `${displayedMenu.length} items found.` : "Hand-crafted dishes made with passion and precision."}
                        </p>
                    </div>
                    
                    <MenuGrid 
                        menu={displayedMenu} 
                        inventory={inventoryDb}
                        onAddToOrder={(item, qty, notes) => handleAddToOrder(item, qty, notes)} 
                        onAskAI={handleSendMessage}
                        currencyConfig={currencyConfig}
                    />
                </div>

                <footer className="bg-brand-dark text-white border-t border-gray-800">
                   <div className="max-w-7xl mx-auto px-6 py-16 text-center md:text-left">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                            <div>
                                <h3 className="text-lg font-bold text-brand-gold mb-4 uppercase">About Us</h3>
                                <p className="text-gray-400 text-sm">{systemSettings.brandName} is a premier dining destination serving the finest ingredients.</p>
                            </div>
                             <div>
                                <h3 className="text-lg font-bold text-brand-gold mb-4 uppercase">Contact</h3>
                                <p className="text-gray-400 text-sm">info@stanleys-cafe.ae | +971 50 429 1207</p>
                            </div>
                             <div>
                                <h3 className="text-lg font-bold text-brand-gold mb-4 uppercase">Location</h3>
                                <p className="text-gray-400 text-sm">Deira, Dubai, UAE</p>
                            </div>
                        </div>
                        <div className="mt-8 pt-8 border-t border-gray-800 text-center text-xs text-gray-500">
                            &copy; 2025 {systemSettings.brandName}. All rights reserved.
                        </div>
                   </div>
                </footer>
             </div>
         )}

         {mode === AppMode.SUPPORT && (
             <div className="h-full overflow-y-auto bg-white">
                 <SupportPage faqs={faqsDb} />
             </div>
         )}

         {mode === AppMode.POS && currentUser && (
             <div className="h-full p-4 bg-gray-200">
                <POSInterface 
                    menu={menu} 
                    inventory={inventoryDb}
                    cart={cart} 
                    onAddToOrder={handleAddToOrder} 
                    onRemoveItem={(idx) => setCart(prev => prev.filter((_, i) => i !== idx))} 
                    onPlaceOrder={handleCheckout}
                    onClearCart={() => setCart([])}
                />
             </div>
         )}

         {mode === AppMode.ADMIN_SHEETS && currentUser && (
             <div className="h-full p-4 bg-gray-100">
                 <AdminSheets 
                    currentUser={currentUser}
                    orders={ordersDb} 
                    logs={activityLogs} 
                    menu={menu} 
                    customers={customersDb} 
                    inventory={inventoryDb}
                    chatHistory={chatHistoryDb}
                    users={usersDb}
                    suppliers={suppliersDb}
                    purchaseOrders={purchaseOrdersDb}
                    deliveryAgents={deliveryAgentsDb}
                    systemSettings={systemSettings}
                    automationRules={automationRules}
                    currentSheetUrl={currentSheetUrl}
                    faqs={faqsDb}
                    onSyncMenu={handleSyncMenu}
                    onMenuUpdate={setMenu}
                    onUpdateUsers={setUsersDb}
                    onUpdateOrderStatus={handleUpdateOrderStatus}
                    onCreateOrder={handleAdminCreateOrder}
                    onUpdateInventory={setInventoryDb}
                    onUpdateSuppliers={setSuppliersDb}
                    onCreatePO={handleCreatePO}
                    onReceivePO={handleReceivePO}
                    onCreateDeliveryAgent={handleCreateDeliveryAgent}
                    onUpdateDeliveryAgents={handleUpdateDeliveryAgents}
                    onAssignAgent={handleAssignAgentToOrder}
                    onUpdateSettings={setSystemSettings}
                    onUpdateAutomationRules={setAutomationRules}
                    onImportData={handleImportData}
                    onUpdateFaqs={handleUpdateFaqs}
                 />
             </div>
         )}

         {mode === AppMode.DASHBOARD && (
             <ChatWidget 
                 messages={messages} 
                 isLoading={isChatLoading} 
                 onSendMessage={handleSendMessage}
             />
         )}

         {mode === AppMode.DASHBOARD && showCart && (
            <div className="fixed inset-0 z-[60] flex justify-end">
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowCart(false)}></div>
                <div className="relative w-full max-w-md h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                    <div className="p-4 flex items-center justify-between border-b border-gray-100 bg-gray-50">
                        <h2 className="font-bold text-lg text-gray-800">Your Order</h2>
                        <button onClick={() => setShowCart(false)} className="text-gray-500 hover:text-gray-800">&times;</button>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        <OrderSummary 
                            cart={cart}
                            total={cart.reduce((sum, i) => sum + (i.price * i.quantity), 0)}
                            orders={ordersDb}
                            onClear={() => setCart([])}
                            onCheckout={handleCheckout}
                            onRemoveItem={(idx) => setCart(prev => prev.filter((_, i) => i !== idx))}
                            onReorder={(items) => setCart(prev => [...prev, ...items])}
                        />
                    </div>
                </div>
            </div>
         )}
      </main>
    </div>
  );
}
