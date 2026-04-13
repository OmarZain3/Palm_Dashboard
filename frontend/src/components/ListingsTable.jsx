function parsePrice(value) {
  if (value === null || value === undefined) return NaN;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

function locationString(row) {
  if (row == null) return '';
  if (typeof row.location === 'string') return row.location;
  if (row.location != null && typeof row.location === 'object') {
    const parts = [row.location.city, row.location.region, row.location.country].filter(
      Boolean
    );
    return parts.join(', ');
  }
  return String(row.location ?? '');
}

function linkHref(row) {
  const u = row?.link ?? row?.url ?? row?.href;
  return typeof u === 'string' ? u : '';
}

function titleString(row) {
  return row?.title != null ? String(row.title) : '';
}

export default function ListingsTable({ rows, sortKey, sortDir, onSortChange }) {
  const handleSort = (key) => {
    if (sortKey === key) {
      onSortChange(key, sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(key, 'asc');
    }
  };

  const sortIndicator = (key) => {
    if (sortKey !== key) return '';
    return sortDir === 'asc' ? ' ▲' : ' ▼';
  };

  return (
    <div className="table-wrap">
      <table className="listings-table">
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">
              <button
                type="button"
                className="th-sort"
                onClick={() => handleSort('price')}
                aria-sort={
                  sortKey === 'price'
                    ? sortDir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                Price{sortIndicator('price')}
              </button>
            </th>
            <th scope="col">
              <button
                type="button"
                className="th-sort"
                onClick={() => handleSort('location')}
                aria-sort={
                  sortKey === 'location'
                    ? sortDir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                Location{sortIndicator('location')}
              </button>
            </th>
            <th scope="col">Link</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const href = linkHref(row);
            const title = titleString(row);
            const loc = locationString(row);
            const priceRaw = row?.price;
            const priceNum = parsePrice(priceRaw);
            const priceDisplay =
              priceRaw !== null && priceRaw !== undefined && priceRaw !== ''
                ? String(priceRaw)
                : Number.isFinite(priceNum)
                  ? String(priceNum)
                  : '—';

            return (
              <tr key={row?.id ?? `${href}-${idx}`}>
                <td data-label="Title">{title || '—'}</td>
                <td data-label="Price">{priceDisplay}</td>
                <td data-label="Location">{loc || '—'}</td>
                <td data-label="Link">
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      Open
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export { parsePrice, locationString, linkHref, titleString };
