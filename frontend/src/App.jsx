import React, { useEffect, useMemo, useState } from 'react';
import { login, register, fetchRestaurants, createOrder, fetchOrders } from './api.js';

const categories = [
  { name: 'Todo', icon: '✳' },
  { name: 'Comida', icon: '🍲' },
  { name: 'Tienda', icon: '🛍️' },
  { name: 'Postres', icon: '🍰' },
  { name: 'Farmacia', icon: '✚' },
];

const categoryFor = (restaurant, index) => {
  const text = `${restaurant.name} ${restaurant.address}`.toLowerCase();
  if (/farmacia|medic|salud/.test(text)) return 'Farmacia';
  if (/pan|pastel|postre|dulce/.test(text)) return 'Postres';
  if (/abarrote|tienda|mini.?súper|super/.test(text)) return 'Tienda';
  return categories[(index % 2) + 1].name;
};

const art = { Comida: '🍲', Tienda: '🧺', Postres: '🥐', Farmacia: '✚' };
const currency = (amount) => `$${Number(amount || 0).toFixed(2)}`;
const statusText = {
  creado: 'Pedido recibido',
  preparando: 'Preparando',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

function Brand() {
  return (
    <span className="brand-mark" aria-hidden="true">
      🐺
    </span>
  );
}

function AuthForm({ onToken }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'cliente' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') await register(form);
      const { token } = await login(form);
      onToken(token);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-brand"><Brand /><span>Lobo <b>Entregas</b></span></div>
        <div className="story-copy">
          <span className="eyebrow">LO LOCAL, EN TU PUERTA</span>
          <h1>Lo que se te antoja,<br />más cerca de ti.</h1>
          <p>Apoya a los negocios de tu comunidad y disfruta tus favoritos sin salir de casa.</p>
        </div>
        <div className="story-art" aria-hidden="true">
          <span className="story-sun" />
          <span className="story-bag">🛍️</span>
          <span className="story-food">🌮</span>
          <span className="story-flower">✳</span>
          <span className="story-caption">Hecho aquí, para ti.</span>
        </div>
        <span className="story-footer">Rafael Lara Grajales · San José Chiapa · Ciudad Modelo · Nopalucan</span>
      </section>

      <section className="auth-panel">
        <div className="auth-mobile-brand"><Brand /><span>Lobo <b>Entregas</b></span></div>
        <form className="auth-form" onSubmit={submit}>
          <span className="eyebrow">{mode === 'login' ? 'QUÉ BUENO TENERTE DE VUELTA' : 'ÚNETE A LA COMUNIDAD'}</span>
          <h2>{mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}</h2>
          <p className="muted">{mode === 'login' ? 'Entra y descubre algo rico cerca de ti.' : 'Unos datos y ya estás dentro.'}</p>
          {mode === 'register' && (
            <>
              <label htmlFor="auth-name">Nombre</label>
              <input id="auth-name" autoComplete="name" placeholder="Tu nombre" value={form.name} onChange={set('name')} required />
              <label htmlFor="auth-role">Quiero usar Lobo como</label>
              <select id="auth-role" value={form.role} onChange={set('role')}>
                <option value="cliente">Cliente</option>
                <option value="repartidor">Repartidor</option>
                <option value="restaurante">Restaurante</option>
              </select>
            </>
          )}
          <label htmlFor="auth-email">Correo electrónico</label>
          <input id="auth-email" type="email" autoComplete="email" placeholder="hola@ejemplo.com" value={form.email} onChange={set('email')} required />
          <label htmlFor="auth-password">Contraseña</label>
          <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••" value={form.password} onChange={set('password')} required />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button primary auth-submit" disabled={busy}>
            {busy ? 'Un momento…' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'} <span aria-hidden="true">→</span>
          </button>
          <p className="auth-switch">
            {mode === 'login' ? '¿Todavía no tienes cuenta?' : '¿Ya tienes una cuenta?'}{' '}
            <button type="button" className="text-button" onClick={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
              {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
            </button>
          </p>
        </form>
        <p className="auth-legal">Al continuar, aceptas nuestros términos y condiciones.</p>
      </section>
    </main>
  );
}

function App() {
  const [token, setToken] = useState(null);
  const [screen, setScreen] = useState('home');
  const [restaurants, setRestaurants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({ restaurantId: null, items: [] });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todo');
  const [selected, setSelected] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('lobo-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lobo-theme', theme); } catch { /* Storage may be disabled. */ }
  }, [theme]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    setLoading(true);
    Promise.all([fetchRestaurants(), fetchOrders(token)])
      .then(([restaurantData, orderData]) => {
        if (!active) return;
        setRestaurants(restaurantData);
        setOrders(orderData);
        setMessage('');
      })
      .catch((error) => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!cartOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [cartOpen]);

  const decoratedRestaurants = useMemo(
    () => restaurants.map((restaurant, index) => ({ ...restaurant, category: categoryFor(restaurant, index), index })),
    [restaurants],
  );
  const visibleRestaurants = decoratedRestaurants.filter((restaurant) => {
    const matchesCategory = category === 'Todo' || restaurant.category === category;
    const matchesSearch = `${restaurant.name} ${restaurant.address} ${restaurant.menu.map((item) => item.name).join(' ')}`
      .toLowerCase().includes(search.toLowerCase().trim());
    return matchesCategory && matchesSearch;
  });
  const activeRestaurant = decoratedRestaurants.find((restaurant) => restaurant.id === selected);
  const cartTotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.items.reduce((sum, item) => sum + item.qty, 0);

  const refreshOrders = async () => {
    try { setOrders(await fetchOrders(token)); } catch (error) { setMessage(error.message); }
  };

  const addItem = (restaurant, item) => {
    if (cart.restaurantId && cart.restaurantId !== restaurant.id) {
      const confirmed = window.confirm(`Tu carrito tiene productos de otro comercio. ¿Vaciarlo y agregar de ${restaurant.name}?`);
      if (!confirmed) return;
      setCart({ restaurantId: restaurant.id, items: [{ ...item, qty: 1 }] });
      setMessage('Se actualizó tu carrito.');
      return;
    }
    setCart((current) => {
      const found = current.items.some((entry) => entry.name === item.name);
      const items = found
        ? current.items.map((entry) => entry.name === item.name ? { ...entry, qty: entry.qty + 1 } : entry)
        : [...current.items, { ...item, qty: 1 }];
      return { restaurantId: restaurant.id, items };
    });
  };

  const updateQuantity = (itemName, change) => {
    setCart((current) => {
      const items = current.items
        .map((item) => item.name === itemName ? { ...item, qty: item.qty + change } : item)
        .filter((item) => item.qty > 0);
      return { restaurantId: items.length ? current.restaurantId : null, items };
    });
  };

  const checkout = async () => {
    try {
      await createOrder(token, cart);
      setCart({ restaurantId: null, items: [] });
      setMessage('¡Pedido realizado! El comercio ya lo recibió.');
      setCartOpen(false);
      setScreen('orders');
      await refreshOrders();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const logout = () => {
    setToken(null);
    setScreen('home');
    setCart({ restaurantId: null, items: [] });
    setOrders([]);
  };

  if (!token) return <AuthForm onToken={setToken} />;

  const nav = [
    { id: 'home', title: 'Descubrir', icon: '⌕' },
    { id: 'orders', title: 'Mis pedidos', icon: '▤' },
    { id: 'favorites', title: 'Favoritos', icon: '♡' },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="sidebar-brand" onClick={() => { setScreen('home'); setSelected(null); }}>
          <Brand /><span>Lobo <b>Entregas</b></span>
        </button>
        <span className="nav-label">MENÚ</span>
        <nav className="side-nav" aria-label="Principal">
          {nav.map((item) => (
            <button key={item.id} className={screen === item.id ? 'active' : ''} onClick={() => { setScreen(item.id); setSelected(null); }}>
              <span className="nav-icon">{item.icon}</span>{item.title}
              {item.id === 'orders' && orders.length > 0 && <span className="nav-count">{orders.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-promo"><span>Una sorpresa<br />te espera cerca.</span><span className="promo-icon">✳</span></div>
          <button className="profile-link" onClick={() => setScreen('profile')}>
            <span className="avatar">L</span><span><b>Mi cuenta</b><small>Preferencias y más</small></span><span className="profile-arrow">›</span>
          </button>
          <button className="logout-link" onClick={logout}>Cerrar sesión <span>↗</span></button>
        </div>
      </aside>

      <div className="content-column">
        <header className="topbar">
          <div className="mobile-brand"><Brand /><b>Lobo Entregas</b></div>
          <div className="location-pill"><span>⌖</span><span><small>ENTREGANDO EN</small><b>Tu localidad</b></span><span className="chevron">⌄</span></div>
          <button className="theme-toggle" aria-label={`Cambiar a modo ${theme === 'light' ? 'oscuro' : 'claro'}`} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? '☾' : '☀'}
          </button>
        </header>

        <main className="page-content">
          {message && <div className={`notice${message.includes('¡Pedido') ? ' success' : ''}`} role="status"><span>{message}</span><button aria-label="Cerrar aviso" onClick={() => setMessage('')}>×</button></div>}

          {screen === 'home' && !selected && (
            <>
              <section className="welcome-hero">
                <span className="eyebrow">SABORES Y NEGOCIOS DE AQUÍ</span>
                <h1>Tu antojo tiene<br /><span>dirección.</span></h1>
                <p>Descubre lo mejor de tu comunidad, recién hecho y hasta tu puerta.</p>
                <div className="hero-doodle" aria-hidden="true"><span>🌮</span><i>✳</i><b>☺</b></div>
              </section>
              <section className="discover-section">
                <div className="section-heading">
                  <div><span className="eyebrow">PARA TI</span><h2>¿Qué se te antoja?</h2></div>
                  <span className="result-count">{visibleRestaurants.length} lugares</span>
                </div>
                <label className="search-box">
                  <span aria-hidden="true">⌕</span>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Busca un platillo o comercio" aria-label="Buscar comercios y platillos" />
                  {search && <button aria-label="Limpiar búsqueda" onClick={() => setSearch('')}>×</button>}
                </label>
                <div className="category-list" role="group" aria-label="Categorías">
                  {categories.map((item) => (
                    <button key={item.name} className={`category-chip${category === item.name ? ' selected' : ''}`} aria-pressed={category === item.name} onClick={() => setCategory(item.name)}>
                      <span>{item.icon}</span>{item.name}
                    </button>
                  ))}
                </div>
                <div className="section-heading restaurant-heading">
                  <div><span className="eyebrow">CERCA DE TI</span><h2>Comercios que te encantarán</h2></div>
                </div>
                {loading ? <div className="loading-grid" aria-label="Cargando comercios"><i /><i /><i /></div> : (
                  <div className="restaurant-grid">
                    {visibleRestaurants.map((restaurant) => (
                      <article className="restaurant-card" key={restaurant.id}>
                        <button className={`favorite-button${favorites.includes(restaurant.id) ? ' saved' : ''}`} aria-label={favorites.includes(restaurant.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'} aria-pressed={favorites.includes(restaurant.id)} onClick={() => setFavorites((current) => current.includes(restaurant.id) ? current.filter((id) => id !== restaurant.id) : [...current, restaurant.id])}>
                          {favorites.includes(restaurant.id) ? '♥' : '♡'}
                        </button>
                        <button className={`restaurant-cover cover-${restaurant.category.toLowerCase()}`} onClick={() => setSelected(restaurant.id)} aria-label={`Ver menú de ${restaurant.name}`}>
                          <span className="cover-orbit" /><span className="cover-emoji">{art[restaurant.category]}</span><span className="cover-category">{restaurant.category}</span>
                        </button>
                        <button className="restaurant-info" onClick={() => setSelected(restaurant.id)}>
                          <span className="restaurant-title">{restaurant.name}</span>
                          <span className="restaurant-address">{restaurant.address || 'Comercio local'}</span>
                          <span className="restaurant-meta"><span>✦ Nuevo en Lobo</span><span>·</span><span>25–35 min</span></span>
                        </button>
                      </article>
                    ))}
                    {!visibleRestaurants.length && <div className="empty-state"><span>⌕</span><h3>No encontramos ese lugar</h3><p>Prueba otra búsqueda o categoría.</p><button className="text-button" onClick={() => { setSearch(''); setCategory('Todo'); }}>Ver todos los comercios</button></div>}
                  </div>
                )}
              </section>
            </>
          )}

          {screen === 'home' && selected && activeRestaurant && (
            <section className="detail-page">
              <button className="back-button" onClick={() => setSelected(null)}>← <span>Todos los comercios</span></button>
              <div className={`detail-cover cover-${activeRestaurant.category.toLowerCase()}`}><span className="cover-orbit" /><span className="detail-emoji">{art[activeRestaurant.category]}</span></div>
              <div className="detail-title-row"><div><span className="eyebrow">{activeRestaurant.category} · {activeRestaurant.address || 'Local'}</span><h1>{activeRestaurant.name}</h1><p>Hecho con cariño en tu comunidad.</p></div><button className={`favorite-button detail-favorite${favorites.includes(activeRestaurant.id) ? ' saved' : ''}`} onClick={() => setFavorites((current) => current.includes(activeRestaurant.id) ? current.filter((id) => id !== activeRestaurant.id) : [...current, activeRestaurant.id])} aria-label="Alternar favorito">{favorites.includes(activeRestaurant.id) ? '♥' : '♡'}</button></div>
              <div className="menu-heading"><div><span className="eyebrow">RECIÉN PREPARADO</span><h2>El menú</h2></div><span className="result-count">{activeRestaurant.menu.length} opciones</span></div>
              {activeRestaurant.menu.length ? <div className="menu-list">{activeRestaurant.menu.map((item) => {
                const quantity = cart.restaurantId === activeRestaurant.id ? cart.items.find((entry) => entry.name === item.name)?.qty || 0 : 0;
                return <article className="menu-item" key={item.name}><span className="menu-illustration">{art[activeRestaurant.category]}</span><div className="menu-copy"><h3>{item.name}</h3><span>{item.description || 'Preparado al momento en tu comunidad.'}</span><b>{currency(item.price)}</b></div>{quantity ? <div className="quantity-control"><button aria-label={`Quitar ${item.name}`} onClick={() => updateQuantity(item.name, -1)}>−</button><b>{quantity}</b><button aria-label={`Agregar ${item.name}`} onClick={() => addItem(activeRestaurant, item)}>+</button></div> : <button className="add-button" aria-label={`Agregar ${item.name}`} onClick={() => addItem(activeRestaurant, item)}>+</button>}</article>;
              })}</div> : <div className="empty-state"><p>Este comercio todavía no tiene productos en su menú.</p></div>}
            </section>
          )}

          {screen === 'orders' && (
            <section className="orders-page">
              <span className="eyebrow">TU HISTORIAL</span><h1>Mis pedidos</h1><p className="page-intro">Aquí puedes volver a tus pedidos y ver cómo van.</p>
              {orders.length ? <div className="orders-list">{orders.map((order) => <article className="order-card" key={order._id}><div className="order-icon">🐺</div><div className="order-content"><div className="order-topline"><b>Pedido #{order._id.slice(-6)}</b><span className={`status status-${order.status}`}>{statusText[order.status] || order.status}</span></div><small>{decoratedRestaurants.find((restaurant) => restaurant.id === order.restaurantId)?.name || 'Comercio local'}</small><p>{order.items.map((item) => `${item.qty} × ${item.name}`).join(' · ')}</p><small>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }) : 'Pedido reciente'}</small></div><b className="order-total">{currency(order.total)}</b></article>)}</div> : <div className="empty-state orders-empty"><span>▤</span><h3>Aún no hay pedidos</h3><p>Cuando hagas tu primer pedido, podrás seguirlo desde aquí.</p><button className="button primary" onClick={() => setScreen('home')}>Explorar comercios <span>→</span></button></div>}
            </section>
          )}

          {screen === 'favorites' && (
            <section className="orders-page">
              <span className="eyebrow">GUARDADOS PARA DESPUÉS</span><h1>Tus favoritos</h1><p className="page-intro">Los lugares que te gustan, todos juntitos.</p>
              {favorites.length ? <div className="restaurant-grid">{decoratedRestaurants.filter((restaurant) => favorites.includes(restaurant.id)).map((restaurant) => <article className="restaurant-card" key={restaurant.id}><button className="favorite-button saved" aria-label="Quitar de favoritos" onClick={() => setFavorites((current) => current.filter((id) => id !== restaurant.id))}>♥</button><button className={`restaurant-cover cover-${restaurant.category.toLowerCase()}`} onClick={() => { setScreen('home'); setSelected(restaurant.id); }}><span className="cover-orbit" /><span className="cover-emoji">{art[restaurant.category]}</span><span className="cover-category">{restaurant.category}</span></button><button className="restaurant-info" onClick={() => { setScreen('home'); setSelected(restaurant.id); }}><span className="restaurant-title">{restaurant.name}</span><span className="restaurant-address">{restaurant.address || 'Comercio local'}</span><span className="restaurant-meta">✦ Nuevo en Lobo · 25–35 min</span></button></article>)}</div> : <div className="empty-state orders-empty"><span>♡</span><h3>Tu lista está esperando</h3><p>Guarda tus comercios favoritos tocando el corazón.</p><button className="button primary" onClick={() => setScreen('home')}>Descubrir comercios <span>→</span></button></div>}
            </section>
          )}

          {screen === 'profile' && (
            <section className="orders-page">
              <span className="eyebrow">TU ESPACIO</span><h1>Mi cuenta</h1><p className="page-intro">Ajusta Lobo a tu manera.</p>
              <div className="preferences-card"><div className="preference-icon">☼</div><div><b>Apariencia</b><p>Elige cómo se ve tu app.</p></div><div className="theme-options"><button className={theme === 'light' ? 'chosen' : ''} onClick={() => setTheme('light')}>Claro</button><button className={theme === 'dark' ? 'chosen' : ''} onClick={() => setTheme('dark')}>Oscuro</button></div></div>
              <button className="mobile-logout" onClick={logout}>Cerrar sesión <span>↗</span></button>
            </section>
          )}
        </main>

        {cartCount > 0 && <button className="cart-bar" onClick={() => setCartOpen(true)}><span className="cart-count">{cartCount}</span><span>Ver carrito</span><b>{currency(cartTotal)} <span aria-hidden="true">→</span></b></button>}
        {cartOpen && <div className="modal-backdrop" onClick={() => setCartOpen(false)}><section className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={(event) => event.stopPropagation()}>
          <button className="drawer-close" aria-label="Cerrar carrito" onClick={() => setCartOpen(false)}>×</button><span className="eyebrow">CASI ES TUYO</span><h2 id="cart-title">Tu carrito</h2><p className="cart-from">{decoratedRestaurants.find((restaurant) => restaurant.id === cart.restaurantId)?.name}</p>
          <div className="cart-items">{cart.items.map((item) => <div className="cart-item" key={item.name}><span className="cart-item-art">{art[decoratedRestaurants.find((restaurant) => restaurant.id === cart.restaurantId)?.category || 'Comida']}</span><div className="cart-item-copy"><b>{item.name}</b><span>{currency(item.price)}</span></div><div className="quantity-control"><button aria-label={`Quitar ${item.name}`} onClick={() => updateQuantity(item.name, -1)}>−</button><b>{item.qty}</b><button aria-label={`Agregar ${item.name}`} onClick={() => addItem(decoratedRestaurants.find((restaurant) => restaurant.id === cart.restaurantId), item)}>+</button></div></div>)}</div>
          <div className="cart-summary"><div><span>Subtotal</span><b>{currency(cartTotal)}</b></div><div><span>Envío</span><b>Se confirma al realizar el pedido</b></div><div className="summary-total"><b>Total</b><strong>{currency(cartTotal)}</strong></div></div>
          <button className="button primary checkout-button" onClick={checkout}>Realizar pedido <span>→</span></button><p className="payment-note">Pago contra entrega · En efectivo</p>
        </section></div>}

        <nav className="mobile-nav" aria-label="Navegación principal">{nav.map((item) => <button key={item.id} className={screen === item.id ? 'active' : ''} onClick={() => { setScreen(item.id); setSelected(null); }}><span>{item.icon}</span>{item.title}</button>)}</nav>
      </div>
    </div>
  );
}

export default App;
