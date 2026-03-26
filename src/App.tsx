import { useEffect, useState } from 'react';
import { Category, MenuItem, Order, Settings } from './types';
import Sidebar from './components/Sidebar';
import POS from './views/POS';
import SettingsView from './views/SettingsView';
import MenuManager from './views/MenuManager';
import Reports from './views/Reports';
import CategoriesManager from './views/CategoriesManager';
import DashboardView from './views/DashboardView';
import { PrinterManager } from './lib/printerManager';
import { createPosCategory, createPosMenuItem, createPosOrder, deletePosCategory, deletePosMenuItem, fetchBootstrap, savePosSettings, updatePosCategory } from './lib/api';

const DEFAULT_SETTINGS: Settings = {
  restaurantName: 'SCANNEX ULTRA POS',
  currencySymbol: 'Rs.',
  cgstPercent: 2.5,
  sgstPercent: 2.5,
  taxInclusive: false,
  enableKot: true,
  printerConnectionType: 'bluetooth',
  paperWidth: '3inch',
  receiptHeader: 'Welcome to Scannex!',
  receiptFooter: 'Thank you for visiting!'
};

const DEFAULT_MENU: MenuItem[] = [
  { id: '1', name: 'Aladdin', price: 150, image: 'https://i.ibb.co/RkqLvXkb/Aladdin.jpg', category: 'Adventure' },
  { id: '2', name: 'Dinosaur World', price: 150, image: 'https://i.ibb.co/fYCyjdwd/Dinsasaur-Tribe.jpg', category: 'Adventure' },
  { id: '3', name: 'Deep Sea Adventure', price: 150, image: 'https://i.ibb.co/FLQ0bB3p/deep-sea.jpg', category: 'Adventure' },
  { id: '4', name: 'Monster of Abyss', price: 150, image: 'https://i.ibb.co/4Zy07xKs/monsterofabyss.jpg', category: 'Adventure' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEFAULT_MENU);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([
    { id: '1', name: 'Adventure', sortOrder: 1 },
    { id: '2', name: 'Thrill', sortOrder: 2 }
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [printer] = useState(() => new PrinterManager());
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    printer.syncSettings(settings);
  }, [printer, settings]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setIsLoading(true);
        const bootstrap = await fetchBootstrap();

        if (!isMounted) return;

        setSettings(bootstrap.settings);
        setMenuItems(bootstrap.menuItems);
        setOrders(bootstrap.orders);
        setCategories(bootstrap.categories);
        setLoadError(null);
      } catch (error) {
        if (!isMounted) return;
        console.error('Failed to load POS bootstrap', error);
        setLoadError('API not reachable. Showing default data until the backend is available.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsConnected(settings.printerConnectionType === 'usb' ? true : printer.isConnected());
    }, 1000);

    return () => clearInterval(interval);
  }, [printer, settings.printerConnectionType]);

  const handleConnect = async () => {
    if (settings.printerConnectionType === 'usb') {
      setIsConnected(true);
      return;
    }

    try {
      await printer.connect(settings);
      setIsConnected(true);
    } catch (err: any) {
      console.error('Connection failed', err);
      const message = err?.message || `Failed to connect to ${settings.printerConnectionType.toUpperCase()} printer.`;
      alert(message);
      throw new Error(message);
    }
  };

  const handleDisconnect = () => {
    printer.disconnect();
    setIsConnected(false);
  };

  const handleOrderComplete = async (order: Order) => {
    try {
      setIsSavingOrder(true);
      await createPosOrder(order);
      setOrders(prev => [...prev, order]);
      setLoadError(null);
    } catch (error) {
      setLoadError('Unable to save the order to MySQL right now.');
      throw error;
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleSaveSettings = async (nextSettings: Settings) => {
    try {
      setIsSavingSettings(true);
      const savedSettings = await savePosSettings(nextSettings);
      setSettings(savedSettings);
      printer.syncSettings(savedSettings);
      setLoadError(null);
    } catch (error) {
      setLoadError('Unable to save settings to MySQL right now.');
      throw error;
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddMenuItem = async (item: Omit<MenuItem, 'id'>) => {
    try {
      const created = await createPosMenuItem(item);
      setMenuItems(prev => [...prev, created]);
      setLoadError(null);
    } catch (error) {
      setLoadError('Unable to save the menu item to MySQL right now.');
      throw error;
    }
  };

  const handleAddCategory = async (name: string) => {
    try {
      const created = await createPosCategory(name);
      setCategories(prev => {
        if (prev.some(category => category.name.toLowerCase() === created.name.toLowerCase())) {
          return prev;
        }
        return [...prev, created].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));
      });
      setLoadError(null);
      return created;
    } catch (error) {
      setLoadError('Unable to save the category to MySQL right now.');
      throw error;
    }
  };

  const handleUpdateCategory = async (id: string, name: string) => {
    const existingCategory = categories.find(category => category.id === id);
    const updated = await updatePosCategory(id, name);
    setCategories(prev => prev.map(category => (category.id === id ? updated : category)));
    if (existingCategory) {
      setMenuItems(prev => prev.map(item => (item.category === existingCategory.name ? { ...item, category: updated.name } : item)));
    }
  };

  const handleDeleteCategory = async (id: string) => {
    await deletePosCategory(id);
    setCategories(prev => prev.filter(category => category.id !== id));
  };

  const handleRemoveMenuItem = async (id: string) => {
    try {
      await deletePosMenuItem(id);
      setMenuItems(prev => prev.filter(item => item.id !== id));
      setLoadError(null);
    } catch (error) {
      setLoadError('Unable to delete the menu item from MySQL right now.');
      throw error;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 font-semibold">
        Loading POS data...
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="flex-1 overflow-hidden relative">
        {loadError && (
          <div className="absolute top-4 left-4 right-4 z-20 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 shadow-sm">
            {loadError}
          </div>
        )}
        {activeTab === 'pos' && (
          <POS
            menuItems={menuItems}
            settings={settings}
            printer={printer}
            isConnected={settings.printerConnectionType === 'usb' ? true : isConnected}
            isSavingOrder={isSavingOrder}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
            onOrderComplete={handleOrderComplete}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        )}
        {activeTab === 'dashboard' && (
          <DashboardView orders={orders} settings={settings} onMenuClick={() => setIsSidebarOpen(true)} />
        )}
        {activeTab === 'inventory' && (
          <MenuManager
            menuItems={menuItems}
            categories={categories}
            onAddItem={handleAddMenuItem}
            onAddCategory={handleAddCategory}
            onRemoveItem={handleRemoveMenuItem}
            settings={settings}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        )}
        {activeTab === 'categories' && (
          <CategoriesManager
            categories={categories}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        )}
        {(activeTab === 'reports-sales' || activeTab === 'reports-customers' || activeTab === 'reports-calendar') && (
          <Reports
            orders={orders}
            settings={settings}
            mode={activeTab === 'reports-calendar' ? 'calendar' : activeTab === 'reports-customers' ? 'customers' : 'sales'}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            setSettings={setSettings}
            onSave={handleSaveSettings}
            isSaving={isSavingSettings}
            onMenuClick={() => setIsSidebarOpen(true)}
          />
        )}
      </main>
    </div>
  );
}
