import axios from 'axios';

const LISTINGS_URL = 'http://localhost:3000/api/listings';

export async function fetchListings() {
  const response = await axios.get(LISTINGS_URL, {
    headers: { Accept: 'application/json' },
    validateStatus: (status) => status >= 200 && status < 300,
  });
  return response.data;
}
