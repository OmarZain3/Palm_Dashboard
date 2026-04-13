import { useCallback, useEffect, useMemo, useState } from 'react';
import ListingsTable, { locationString, parsePrice } from './components/ListingsTable.jsx';
import Filters from './components/Filters.jsx';
import { fetchListings } from './services/api.js';

function normalizeListingsPayload(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.listings)) return data.listings;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.results)) return data.results;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

function compareStrings(a, b, dir) {
  const cmp = String(a).localeCompare(String(b), undefined, { sensitivity: 'base' });
  return dir === 'asc' ? cmp : -cmp;
}

function compareNumbers(a, b, dir) {
  const na = Number.isFinite(a) ? a : Number.POSITIVE_INFINITY;
  const nb = Number.isFinite(b) ? b : Number.POSITIVE_INFINITY;
  if (na < nb) return dir === 'asc' ? -1 : 1;
  if (na > nb) return dir === 'asc' ? 1 : -1;
  return 0;
}

export default function App() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sortKey, setSortKey] = useState('price');
  const [sortDir, setSortDir] = useState('asc');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchListings();
      setListings(normalizeListingsPayload(data));
    } catch (e) {
      const message =
        e?.response?.data?.message ||
        e?.message ||
        'Failed to load listings. Ensure the API is running at http://localhost:3000.';
      setError(String(message));
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const minNum = minPrice === '' ? null : Number(minPrice);
  const maxNum = maxPrice === '' ? null : Number(maxPrice);
  const minValid = minNum !== null && Number.isFinite(minNum);
  const maxValid = maxNum !== null && Number.isFinite(maxNum);
  const locNeedle = locationFilter.trim().toLowerCase();

  const filtered = useMemo(() => {
    return listings.filter((row) => {
      const p = parsePrice(row?.price);
      if (minValid && (!Number.isFinite(p) || p < minNum)) return false;
      if (maxValid && (!Number.isFinite(p) || p > maxNum)) return false;
      if (locNeedle) {
        const loc = locationString(row).toLowerCase();
        if (!loc.includes(locNeedle)) return false;
      }
      return true;
    });
  }, [listings, minValid, maxValid, minNum, maxNum, locNeedle]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      if (sortKey === 'price') {
        return compareNumbers(parsePrice(a?.price), parsePrice(b?.price), sortDir);
      }
      return compareStrings(locationString(a), locationString(b), sortDir);
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const onSortChange = (key, dir) => {
    setSortKey(key);
    setSortDir(dir);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Hidden Deals</h1>
        <button type="button" className="btn-secondary" onClick={load} disabled={loading}>
          Refresh
        </button>
      </header>

      <Filters
        minPrice={minPrice}
        maxPrice={maxPrice}
        locationFilter={locationFilter}
        onMinPriceChange={setMinPrice}
        onMaxPriceChange={setMaxPrice}
        onLocationChange={setLocationFilter}
      />

      {loading && (
        <div className="state state-loading" role="status" aria-live="polite">
          Loading listings…
        </div>
      )}

      {!loading && error && (
        <div className="state state-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={load}>
            Try again
          </button>
        </div>
      )}

      {!loading &&
        !error &&
        listings.length === 0 &&
        sorted.length === 0 && (
          <div className="state state-empty" role="status">
            No listings were returned from the API.
          </div>
        )}

      {!loading &&
        !error &&
        listings.length > 0 &&
        sorted.length === 0 && (
          <div className="state state-empty" role="status">
            No listings match your filters.
          </div>
        )}

      {!loading && !error && sorted.length > 0 && (
        <ListingsTable
          rows={sorted}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={onSortChange}
        />
      )}

      <footer className="app-footer">
        <span className="muted">
          Data source: <code>http://localhost:3000/api/listings</code>
        </span>
      </footer>
    </div>
  );
}
