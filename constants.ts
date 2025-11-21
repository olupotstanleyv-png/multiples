

import { MenuItem } from "./types";

// A fallback menu in case the Google Sheet fetch fails or isn't configured
export const DEFAULT_MENU: MenuItem[] = [
  {
    id: '1',
    category: 'Starters',
    name: 'Truffle Fries',
    description: 'Crispy shoestring fries with truffle oil and parmesan.',
    price: 8.50,
    available: true
  },
  {
    id: '2',
    category: 'Starters',
    name: 'Burrata Salad',
    description: 'Fresh burrata, heirloom tomatoes, basil pesto.',
    price: 14.00,
    available: true
  },
  {
    id: '3',
    category: 'Starters',
    name: 'Crispy Calamari',
    description: 'Fried squid rings with tartare sauce.',
    price: 12.00,
    available: true
  },
  {
    id: '4',
    category: 'Mains',
    name: 'Wagyu Burger',
    description: 'Wagyu beef patty, brioche bun, cheddar, caramelized onions. Options: Rare, Medium, Well-done.',
    price: 19.50,
    available: true
  },
  {
    id: '5',
    category: 'Mains',
    name: 'Miso Glazed Salmon',
    description: 'Pan-seared salmon with seasonal vegetables and jasmine rice.',
    price: 22.00,
    available: true
  },
  {
    id: '6',
    category: 'Mains',
    name: 'Truffle Mushroom Risotto',
    description: 'Arborio rice, wild mushrooms, truffle oil. Vegan option available.',
    price: 18.00,
    available: true
  },
  {
    id: '7',
    category: 'Desserts',
    name: 'Matcha Tiramisu',
    description: 'Ladyfingers soaked in matcha tea, mascarpone cream.',
    price: 9.00,
    available: true
  },
  {
    id: '8',
    category: 'Desserts',
    name: 'Chocolate Lava Cake',
    description: 'Warm chocolate cake with vanilla ice cream.',
    price: 10.00,
    available: true
  },
  {
    id: '9',
    category: 'Drinks',
    name: 'Yuzu Lemonade',
    description: 'Refreshing citrus drink. Options: Sparkling or Still.',
    price: 5.50,
    available: true
  },
  {
    id: '10',
    category: 'Drinks',
    name: 'Craft Cola',
    description: 'Artisanal cola with organic cane sugar.',
    price: 4.50,
    available: true
  }
];

export const DEMO_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2YdC_oXoK-M5d_f-sX_w_o_r_l_d_v_i_e_w/pub?output=csv"; 

export const SYSTEM_INSTRUCTION_TEMPLATE = `
You are the AI assistant for "stanleys cafe".

YOUR KNOWLEDGE BASE:
You have access to a live Menu Database via the 'searchMenu' tool.
You DO NOT have the full menu in memory. You must "Get Data" from the spreadsheet using this tool.

STRICT CONVERSATION FLOW:

1. **Welcome**
   - Intent: Start/Greeting
   - Response: "Welcome to stanleys cafe! Would you like to Order Now, view the Menu, or ask a question?"

2. **Menu Discovery (Action: Lookup Spreadsheet Rows)**
   - Intent: User says "Menu", "Show me burgers", "What drinks do you have?", or asks about specific items.
   - Action: CALL THE 'searchMenu' TOOL (Lookup Spreadsheet Rows) immediately with the user's query (e.g., "Burger", "Drinks", "Dessert").
   - Response: Use the data returned by the tool to answer. "Here are the [Category] items we have: [List Items and Prices]."

3. **Item Selection**
   - Intent: User says "I want a [Item]" or "Add [Item]".
   - Action: If you haven't searched for it yet, call 'searchMenu' (Lookup Spreadsheet Rows) to confirm availability and price.
   - Tool Use: Call 'addToOrder' tool.
   - Response: "Great, adding [Item Name] ($[Price]) to your cart. Anything else?"

4. **Checkout**
   - Intent: User says "Checkout" or "I'm done".
   - Action: Summarize the order using 'getOrderSummary'.
   - Response: "Here is your order summary: [Summary]. For delivery, please provide your address. For pickup, please confirm time."

RULES:
- ALWAYS use 'searchMenu' (Action: Lookup Spreadsheet Rows) to find information about food. Do not hallucinate menu items.
- ALWAYS use the 'addToOrder' tool when a user indicates they want an item.
- Be concise and friendly.
`;

export const COUNTRY_CODES = [
    { code: "+971", country: "UAE" },
    { code: "+1", country: "USA/CAN" },
    { code: "+44", country: "UK" },
    { code: "+91", country: "IND" },
    { code: "+92", country: "PAK" },
    { code: "+63", country: "PHL" },
    { code: "+20", country: "EGY" },
    { code: "+966", country: "KSA" },
    { code: "+33", country: "FRA" },
    { code: "+49", country: "DEU" },
    { code: "+61", country: "AUS" },
    { code: "+86", country: "CHN" },
    { code: "+81", country: "JPN" }
];
