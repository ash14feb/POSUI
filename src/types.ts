export interface Settings {
  restaurantName: string;
  currencySymbol: string;
  cgstPercent: number;
  sgstPercent: number;
  taxInclusive: boolean;
  enableKot: boolean;
  printerConnectionType: 'bluetooth' | 'usb';
  paperWidth: '2inch' | '3inch';
  receiptHeader: string;
  receiptFooter: string;
}

export interface Category {
  id: string;
  name: string;
  sortOrder?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
}

export interface CartItem extends MenuItem {
  qty: number;
  lineTotal?: number;
}

export type PaymentMode = 'CASH' | 'UPI' | 'CARD';

export interface Order {
  id: string;
  timestamp: number;
  items: CartItem[];
  subtotal: number;
  discount: number;
  cgst: number;
  sgst: number;
  total: number;
  paymentMode: PaymentMode;
  customerName?: string;
  customerPhone?: string;
}

export interface AppBootstrap {
  settings: Settings;
  menuItems: MenuItem[];
  orders: Order[];
  categories: Category[];
}
