import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, X } from 'lucide-react';
import { productsAPI } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../components/ui/select';

const ProductsPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
    const [showFilters, setShowFilters] = useState(false);

    const category = searchParams.get('category') || '';
    const sortBy = searchParams.get('sort') || 'featured';

    useEffect(() => {
        fetchProducts();
    }, [searchParams]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const params = {};
            if (category) params.category = category;
            if (searchParams.get('search')) params.search = searchParams.get('search');
            if (searchParams.get('featured') === 'true') params.featured = true;

            const response = await productsAPI.getAll(params);
            let data = response.data;

            // Sort products
            if (sortBy === 'price-low') {
                data.sort((a, b) => a.price - b.price);
            } else if (sortBy === 'price-high') {
                data.sort((a, b) => b.price - a.price);
            } else if (sortBy === 'name') {
                data.sort((a, b) => a.name.localeCompare(b.name));
            } else {
                // Featured first
                data.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
            }

            setProducts(data);
        } catch (error) {
            console.error('Failed to fetch products:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        const params = new URLSearchParams(searchParams);
        if (searchQuery) {
            params.set('search', searchQuery);
        } else {
            params.delete('search');
        }
        setSearchParams(params);
    };

    const handleCategoryChange = (value) => {
        const params = new URLSearchParams(searchParams);
        if (value && value !== 'all') {
            params.set('category', value);
        } else {
            params.delete('category');
        }
        setSearchParams(params);
    };

    const handleSortChange = (value) => {
        const params = new URLSearchParams(searchParams);
        params.set('sort', value);
        setSearchParams(params);
    };

    const clearFilters = () => {
        setSearchQuery('');
        setSearchParams({});
    };

    const categories = [
        { value: 'all', label: 'All Products' },
        { value: 'cleaning', label: 'Cleaning' },
        { value: 'skincare', label: 'Skincare' },
        { value: 'lifecare', label: 'Life Care' },
    ];

    const sortOptions = [
        { value: 'featured', label: 'Featured' },
        { value: 'price-low', label: 'Price: Low to High' },
        { value: 'price-high', label: 'Price: High to Low' },
        { value: 'name', label: 'Name: A to Z' },
    ];

    const hasActiveFilters = category || searchParams.get('search');

    return (
        <Layout>
            <div className="py-8 md:py-12">
                <div className="container-main">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                            {category ? categories.find(c => c.value === category)?.label || 'Products' : 'All Products'}
                        </h1>
                        <p className="text-muted-foreground mt-2">
                            {products.length} products found
                        </p>
                    </div>

                    {/* Filters Bar */}
                    <div className="flex flex-col md:flex-row gap-4 mb-8">
                        {/* Search */}
                        <form onSubmit={handleSearch} className="flex-1 relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search products..."
                                className="search-bar"
                                data-testid="product-search"
                            />
                        </form>

                        <div className="flex gap-4">
                            {/* Category Filter */}
                            <Select value={category || 'all'} onValueChange={handleCategoryChange}>
                                <SelectTrigger className="w-[160px] rounded-full" data-testid="category-filter">
                                    <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Sort */}
                            <Select value={sortBy} onValueChange={handleSortChange}>
                                <SelectTrigger className="w-[180px] rounded-full" data-testid="sort-filter">
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sortOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Clear Filters */}
                            {hasActiveFilters && (
                                <Button
                                    variant="outline"
                                    onClick={clearFilters}
                                    className="rounded-full"
                                    data-testid="clear-filters"
                                >
                                    <X className="w-4 h-4 mr-2" />
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Active Filters Tags */}
                    {hasActiveFilters && (
                        <div className="flex flex-wrap gap-2 mb-6">
                            {category && (
                                <span className="inline-flex items-center gap-2 px-3 py-1 bg-secondary rounded-full text-sm">
                                    {categories.find(c => c.value === category)?.label}
                                    <button
                                        onClick={() => handleCategoryChange('all')}
                                        className="hover:text-destructive"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                            {searchParams.get('search') && (
                                <span className="inline-flex items-center gap-2 px-3 py-1 bg-secondary rounded-full text-sm">
                                    Search: "{searchParams.get('search')}"
                                    <button
                                        onClick={() => {
                                            setSearchQuery('');
                                            const params = new URLSearchParams(searchParams);
                                            params.delete('search');
                                            setSearchParams(params);
                                        }}
                                        className="hover:text-destructive"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            )}
                        </div>
                    )}

                    {/* Products Grid */}
                    {loading ? (
                        <div className="product-grid">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden animate-pulse">
                                    <div className="aspect-square bg-muted" />
                                    <div className="p-4 space-y-3">
                                        <div className="h-4 bg-muted rounded w-1/4" />
                                        <div className="h-5 bg-muted rounded w-3/4" />
                                        <div className="h-4 bg-muted rounded w-full" />
                                        <div className="h-8 bg-muted rounded w-1/3" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : products.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-24 h-24 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-10 h-10 text-muted-foreground" />
                            </div>
                            <h3 className="text-xl font-semibold text-foreground mb-2">No products found</h3>
                            <p className="text-muted-foreground mb-6">Try adjusting your search or filter criteria</p>
                            <Button onClick={clearFilters} className="rounded-full" data-testid="clear-and-browse">
                                Browse All Products
                            </Button>
                        </div>
                    ) : (
                        <div className="product-grid">
                            {products.map((product, index) => (
                                <div key={product.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                                    <ProductCard product={product} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
};

export default ProductsPage;
