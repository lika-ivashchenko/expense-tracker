const COMMENTS_URL = 'https://jsonplaceholder.typicode.com/comments?postId=2';
const RATE_URL = 'https://api.frankfurter.dev/v2/rate';

const reloadButton = document.querySelector('#reload-button');
const loadStatus = document.querySelector('#load-status');
const loadError = document.querySelector('#load-error');

const converterForm = document.querySelector('#converter form');
const convertAmount = document.querySelector('#convert-amount');
const convertFrom = document.querySelector('#convert-from');
const convertTo = document.querySelector('#convert-to');
const convertButton = document.querySelector('#convert-button');
const convertResult = document.querySelector('#convert-result');
const convertError = document.querySelector('#convert-error');

function todayISO() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 10);
}

// API не повертає суму, тому вона виводиться з довжини коментаря
function commentToOperation(comment) {
    return {
        name: comment.name,
        note: comment.body,
        category: 'other',
        date: todayISO(),
        amount: 50 + comment.body.length % 250,
        type: 'витрата',
        source: 'api'
    };
}

function setLoading(isLoading) {
    loadStatus.hidden = !isLoading;
    reloadButton.disabled = isLoading;
}

// Мок-операції з JSONPlaceholder: GET /comments?postId=2 (name — призначення, body — коментар)
async function loadOperations() {
    setLoading(true);
    loadError.textContent = '';

    try {
        const response = await fetch(COMMENTS_URL);
        if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);

        const comments = await response.json();
        const local = operations.filter(item => item.source !== 'api');
        operations.splice(0, operations.length, ...comments.map(commentToOperation), ...local);

        renderOperations(operations);
        updateBalance();
    } catch (error) {
        loadError.textContent = 'Не вдалося завантажити операції. Спробуйте пізніше.';
        console.error(error);
    } finally {
        setLoading(false);
    }
}

// Курс обміну з Frankfurter API: GET /v2/rate/{base}/{quote}
async function fetchRate(from, to) {
    if (from === to) return 1;

    const response = await fetch(`${RATE_URL}/${from}/${to}`);
    if (!response.ok) throw new Error(`Сервер відповів кодом ${response.status}`);

    const { rate } = await response.json();
    return rate;
}

const formatMoney = (value, currency) =>
    new Intl.NumberFormat('uk-UA', { style: 'currency', currency }).format(value);

converterForm.addEventListener('submit', async event => {
    event.preventDefault();

    const amount = Number(convertAmount.value);
    const from = convertFrom.value;
    const to = convertTo.value;

    convertButton.disabled = true;
    convertError.textContent = '';
    convertResult.textContent = 'Завантаження…';

    try {
        const rate = await fetchRate(from, to);
        convertResult.textContent = `${formatMoney(amount, from)} = ${formatMoney(amount * rate, to)} (курс: 1 ${from} = ${rate} ${to})`;
    } catch (error) {
        convertResult.textContent = '';
        convertError.textContent = 'Не вдалося отримати курс валют. Спробуйте пізніше.';
        console.error(error);
    } finally {
        convertButton.disabled = false;
    }
});

reloadButton.addEventListener('click', loadOperations);

loadOperations();
