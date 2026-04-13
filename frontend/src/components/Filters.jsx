export default function Filters({
  minPrice,
  maxPrice,
  locationFilter,
  onMinPriceChange,
  onMaxPriceChange,
  onLocationChange,
}) {
  return (
    <div className="filters" role="search" aria-label="Listing filters">
      <div className="filter-field">
        <label htmlFor="filter-min-price">Min price</label>
        <input
          id="filter-min-price"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="0"
          value={minPrice}
          onChange={(e) => onMinPriceChange(e.target.value)}
        />
      </div>
      <div className="filter-field">
        <label htmlFor="filter-max-price">Max price</label>
        <input
          id="filter-max-price"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="Any"
          value={maxPrice}
          onChange={(e) => onMaxPriceChange(e.target.value)}
        />
      </div>
      <div className="filter-field filter-field-grow">
        <label htmlFor="filter-location">Location</label>
        <input
          id="filter-location"
          type="search"
          autoComplete="off"
          placeholder="Filter by location"
          value={locationFilter}
          onChange={(e) => onLocationChange(e.target.value)}
        />
      </div>
    </div>
  );
}
