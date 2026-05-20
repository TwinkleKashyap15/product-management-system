import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useParams } from 'react-router-dom';
import { Shield, Plus, Edit2, Trash2, LogOut, Package, Mail, Lock, User as UserIcon, DollarSign, Tag, Info, ListFilter } from 'lucide-react';
import axios from 'axios';

// =========================================================================
// 1. GLOBAL STATE CONTEXT & SETUP
// =========================================================================
const AuthContext = createContext(null);
const API_BASE_URL = 'http://localhost:5000/api';

export default function App() {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('user_data');
        return savedUser ? JSON.parse(savedUser) : null;
    });
    const [token, setToken] = useState(() => localStorage.getItem('auth_token'));

    const login = (jwt, userData) => {
        localStorage.setItem('auth_token', jwt);
        localStorage.setItem('user_data', JSON.stringify(userData));
        setToken(jwt);
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        setToken(null);
        setUser(null);
    };

    // Axios Authorization Header Integration
    useEffect(() => {
        if (token) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        } else {
            delete axios.defaults.headers.common['Authorization'];
        }
    }, [token]);

    return (
        <AuthContext.Provider value={{ user, token, login, logout }}>
            <BrowserRouter>
                <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
                    <Navigation />
                    <main className="flex-grow container mx-auto px-4 py-8">
                        <Routes>
                            {/* Public Access Gates */}
                            <Route path="/login" element={!token ? <Login /> : <Navigate to="/dashboard" />} />
                            <Route path="/signup" element={!token ? <Signup /> : <Navigate to="/dashboard" />} />

                            {/* Secure User Protected Portals */}
                            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                            
                            {/* Secure Admin CRUD Access Control Routes */}
                            <Route path="/admin/add-product" element={<AdminRoute><ProductForm /></AdminRoute>} />
                            <Route path="/admin/edit-product/:id" element={<AdminRoute><ProductForm /></AdminRoute>} />

                            {/* Standard Redirection Fallback */}
                            <Route path="*" element={<Navigate to={token ? "/dashboard" : "/login"} />} />
                        </Routes>
                    </main>
                    <Footer />
                </div>
            </BrowserRouter>
        </AuthContext.Provider>
    );
}

// =========================================================================
// 2. ROUTE GUARD PROTECTION MIDDLEWARE
// =========================================================================
function ProtectedRoute({ children }) {
    const { token } = useContext(AuthContext);
    return token ? children : <Navigate to="/login" />;
}

function AdminRoute({ children }) {
    const { token, user } = useContext(AuthContext);
    if (!token) return <Navigate to="/login" />;
    return user && user.role === 'admin' ? children : <Navigate to="/dashboard" />;
}

// =========================================================================
// 3. UI COMPONENTS (NAVIGATION & FOOTER)
// =========================================================================
function Navigation() {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    return (
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                <Link to="/dashboard" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
                        <Package size={22} />
                    </div>
                    <div>
                        <span className="font-bold text-slate-900 block leading-none">ProductHub</span>
                        <span className="text-xs font-semibold text-slate-400">Inventory Portal v2</span>
                    </div>
                </Link>

                {user ? (
                    <div className="flex items-center gap-4">
                        <div className="hidden md:block text-right">
                            <span className="text-sm font-semibold text-slate-800 block">{user.name}</span>
                            <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                                {user.role === 'admin' ? '🛡️ Administrator' : '👤 Operator'}
                            </span>
                        </div>
                        <button 
                            onClick={() => { logout(); navigate('/login'); }}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all"
                        >
                            <LogOut size={16} />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <Link to="/login" className="text-slate-700 hover:bg-slate-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Login</Link>
                        <Link to="/signup" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">Sign Up</Link>
                    </div>
                )}
            </div>
        </nav>
    );
}

function Footer() {
    return (
        <footer className="bg-white border-t border-slate-200 py-6 text-center text-sm text-slate-400 font-semibold">
            <p>© 2026 Level 2 Full Stack Product Management. Built for Internship Submission.</p>
        </footer>
    );
}

// =========================================================================
// 4. USER ACCESS VIEWS (LOGIN & SIGNUP)
// =========================================================================
function Login() {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
            login(res.data.token, res.data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Server connection error during validation');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto my-12 bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-1">Welcome Back</h2>
            <p className="text-sm text-slate-400 text-center mb-6 font-semibold">Log in to manage items and categories</p>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium">
                    ⚠️ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="email" required placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <button 
                    type="submit" disabled={loading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                >
                    {loading ? 'Validating credentials...' : 'Sign In'}
                </button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-6 font-medium">
                New user? <Link to="/signup" className="text-indigo-600 font-bold hover:underline">Create an account</Link>
            </p>
        </div>
    );
}

function Signup() {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('user');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await axios.post(`${API_BASE_URL}/auth/signup`, { name, email, password, role });
            login(res.data.token, res.data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Server connection error during sign up');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto my-6 bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
            <h2 className="text-2xl font-bold text-slate-900 text-center mb-1">Create Account</h2>
            <p className="text-sm text-slate-400 text-center mb-6 font-semibold">Join ProductHub today</p>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium">
                    ⚠️ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Full Name</label>
                    <div className="relative">
                        <UserIcon className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="text" required placeholder="Alex Mercer" value={name} onChange={(e) => setName(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="email" required placeholder="alex@company.com" value={email} onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="password" required placeholder="Minimum 6 characters" value={password} onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Account Role</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            type="button" onClick={() => setRole('user')}
                            className={`py-3 rounded-xl border text-sm font-bold transition-all ${role === 'user' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >
                            Operator (Read-Only)
                        </button>
                        <button 
                            type="button" onClick={() => setRole('admin')}
                            className={`py-3 rounded-xl border text-sm font-bold transition-all ${role === 'admin' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >
                            🛡️ Administrator (Full-CRUD)
                        </button>
                    </div>
                </div>

                <button 
                    type="submit" disabled={loading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                >
                    {loading ? 'Creating Account...' : 'Complete Signup'}
                </button>
            </form>

            <p className="text-center text-sm text-slate-500 mt-6 font-medium">
                Already registered? <Link to="/login" className="text-indigo-600 font-bold hover:underline">Log In</Link>
            </p>
        </div>
    );
}

// =========================================================================
// 5. DATA INVENTORY VIEW (DASHBOARD)
// =========================================================================
function Dashboard() {
    const { user } = useContext(AuthContext);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const fetchAllProducts = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/products`);
            setProducts(res.data.products);
        } catch (err) {
            setError('Could not retrieve active listings from server database.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllProducts();
    }, []);

    const deleteHandler = async (id) => {
        if (!window.confirm('Delete this product permanently from system data?')) return;
        try {
            const res = await axios.delete(`${API_BASE_URL}/products/${id}`);
            setSuccessMsg(res.data.message || 'Item deleted successfully.');
            // Re-fetch product data
            fetchAllProducts();
            // Automatically clear status updates
            setTimeout(() => setSuccessMsg(''), 4000);
        } catch (err) {
            setError(err.response?.data?.message || 'Error executing delete command.');
            setTimeout(() => setError(''), 4000);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Active Inventory Records</h1>
                    <p className="text-sm text-slate-400 font-semibold mt-1">
                        Viewing {products.length} registered products inside system database
                    </p>
                </div>

                {user && user.role === 'admin' && (
                    <Link 
                        to="/admin/add-product"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-indigo-100"
                    >
                        <Plus size={18} />
                        Add New Item
                    </Link>
                )}
            </div>

            {/* Notification Indicators */}
            {successMsg && (
                <div className="p-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-sm font-semibold">
                    ✅ {successMsg}
                </div>
            )}
            {error && (
                <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-semibold">
                    ⚠️ {error}
                </div>
            )}

            {loading ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="text-slate-400 text-sm font-bold mt-4">Connecting with MongoDB Cloud Instance...</p>
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto px-6">
                    <Package className="text-slate-300 mx-auto mb-4" size={54} />
                    <h3 className="text-lg font-bold text-slate-800">No Inventory Data Found</h3>
                    <p className="text-slate-400 text-sm mt-1 mb-6 font-semibold">
                        The MongoDB Cloud collection is currently empty.
                    </p>
                    {user?.role === 'admin' ? (
                        <Link to="/admin/add-product" className="bg-indigo-600 text-white font-bold px-5 py-3 rounded-lg hover:bg-indigo-700">
                            Create First Listing
                        </Link>
                    ) : (
                        <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg font-bold">Please log in as an Admin to create database records.</p>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((p) => (
                        <div key={p._id} className="bg-white border border-slate-200 hover:border-indigo-100 rounded-2xl shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between relative overflow-hidden group">
                            {/* Accent line */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 group-hover:bg-indigo-500 transition-colors" />

                            <div className="space-y-4">
                                <div className="flex items-start justify-between">
                                    <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                                        {p.category}
                                    </span>
                                    <span className="text-lg font-extrabold text-slate-900">${p.price.toFixed(2)}</span>
                                </div>

                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 leading-tight mb-1">{p.name}</h3>
                                    <p className="text-sm text-slate-500 line-clamp-3 font-medium">{p.description}</p>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                                <span className="text-xs text-slate-400 font-bold">
                                    Added by: <span className="text-slate-600">{p.createdBy?.name || 'System'}</span>
                                </span>

                                {user && user.role === 'admin' && (
                                    <div className="flex gap-1.5 shrink-0">
                                        <Link 
                                            to={`/admin/edit-product/${p._id}`}
                                            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-slate-100"
                                            title="Edit Item"
                                        >
                                            <Edit2 size={15} />
                                        </Link>
                                        <button 
                                            onClick={() => deleteHandler(p._id)}
                                            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-slate-100"
                                            title="Delete Item"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// =========================================================================
// 6. MANAGEMENT FORMS (ADD & EDIT)
// =========================================================================
function ProductForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (id) {
            // Edit Mode Lookups
            const loadProductDetails = async () => {
                try {
                    const res = await axios.get(`${API_BASE_URL}/products`);
                    const product = res.data.products.find(item => item._id === id);
                    if (product) {
                        setName(product.name);
                        setPrice(product.price);
                        setCategory(product.category);
                        setDescription(product.description);
                    }
                } catch (err) {
                    setError('Error locating requested item specifications.');
                }
            };
            loadProductDetails();
        }
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const dataset = { name, price: parseFloat(price), category, description };

        try {
            if (id) {
                // Update Path
                await axios.put(`${API_BASE_URL}/products/${id}`, dataset);
            } else {
                // Creation Path
                await axios.post(`${API_BASE_URL}/products`, dataset);
            }
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Error occurred saving product settings.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-1">{id ? 'Modify Product Specifications' : 'Add New Inventory Asset'}</h2>
            <p className="text-sm text-slate-400 mb-6 font-semibold">Ensure all technical details match active database labels</p>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium">
                    ⚠️ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Product Name</label>
                        <div className="relative">
                            <Package className="absolute left-3 top-3.5 text-slate-400" size={18} />
                            <input 
                                type="text" required placeholder="Smart Watch" value={name} onChange={(e) => setName(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Price ($)</label>
                        <div className="relative">
                            <DollarSign className="absolute left-3 top-3.5 text-slate-400" size={18} />
                            <input 
                                type="number" required step="0.01" min="0.01" placeholder="49.99" value={price} onChange={(e) => setPrice(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Category Segment</label>
                    <div className="relative">
                        <Tag className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <input 
                            type="text" required placeholder="Electronics, Apparel, Accessories etc." value={category} onChange={(e) => setCategory(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Item Description Specifications</label>
                    <div className="relative">
                        <Info className="absolute left-3 top-3.5 text-slate-400" size={18} />
                        <textarea 
                            required rows="4" placeholder="Brief summary of item hardware specifications or model details..." value={description} onChange={(e) => setDescription(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                        />
                    </div>
                </div>

                <div className="flex gap-4 pt-4 border-t border-slate-100">
                    <button 
                        type="button" onClick={() => navigate('/dashboard')}
                        className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl transition-all"
                    >
                        Discard Changes
                    </button>
                    <button 
                        type="submit" disabled={loading}
                        className="w-1/2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    >
                        {loading ? 'Executing Operations...' : id ? 'Apply Modifications' : 'Commit to Database'}
                    </button>
                </div>
            </form>
        </div>
    );
}
