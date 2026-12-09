const TRANSACTIONS_URL = '/api/transactions';
const RATE_URL = 'https://api.frankfurter.dev/v2/rate';

function todayISO() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 10);
}

// Локальні транзакції з власного сервера: GET /api/transactions[?category=...]
async function fetchTransactions(category) {
    const url = category
        ? `${TRANSACTIONS_URL}?category=${encodeURIComponent(category)}`
        : TRANSACTIONS_URL;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);
    return response.json();
}

// Курс обміну з Frankfurter API: GET /v2/rate/{base}/{quote}
async function fetchRate(from, to) {
    if (from === to) return 1;

    const response = await fetch(`${RATE_URL}/${from}/${to}`);
    if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);

    const { rate } = await response.json();
    return rate;
}
