import { createContext, useContext, useState, useEffect, useMemo} from "react";
import { fetchProducts, searchProducts } from "../data/products.js";

const ProductsContext = createContext(null);

export function ProductsProvider({children}) {
    const [products, setProducts] = useState([]);
    const [status, setStatus] = useState('loading') //possible values: loading, ready, error

    useEffect(() => {
        let cancelled = false;
        fetchProducts()
            .then((res) => {
                if(!cancelled){ setProducts(res); setStatus('ready'); }
            })
            .catch(() => {
                if(!cancelled){setStatus('error')}
            });
        return (() => { cancelled = true; });
    }, []);

    const value = useMemo(() => ({
        products,
        status,
        getProduct: (id) => products.find((p) => p.id === id),
        search: (q) => searchProducts(products, q),
    }),[products, status]);

    return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export function useProducts(){
    const ctx = useContext(ProductsContext);
    if(!ctx) throw new Error('useProducts must be inside <ProductProvider>.');
    return ctx;
}