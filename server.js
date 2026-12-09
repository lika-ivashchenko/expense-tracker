const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

const transactions = [
    { id: 'api-1', name: 'Стипендія', category: 'income', date: '2026-12-01', amount: 3000, type: 'дохід', note: 'Грудень', source: 'api' },
    { id: 'api-2', name: 'Обід у їдальні', category: 'food', date: '2026-12-02', amount: 120, type: 'витрата', note: '', source: 'api' },
    { id: 'api-3', name: 'Проїзд у метро', category: 'transport', date: '2026-12-02', amount: 40, type: 'витрата', note: '', source: 'api' },
    { id: 'api-4', name: 'Кава', category: 'food', date: '2026-12-03', amount: 85, type: 'витрата', note: 'З друзями', source: 'api' },
    { id: 'api-5', name: 'Кіно', category: 'entertainment', date: '2026-12-04', amount: 220, type: 'витрата', note: '', source: 'api' },
    { id: 'api-6', name: 'Аптека', category: 'health', date: '2026-12-05', amount: 160, type: 'витрата', note: 'Вітаміни', source: 'api' },
    { id: 'api-7', name: 'Зошити', category: 'shopping', date: '2026-12-06', amount: 135, type: 'витрата', note: '', source: 'api' },
    { id: 'api-8', name: 'Інтернет', category: 'housing', date: '2026-12-07', amount: 250, type: 'витрата', note: '', source: 'api' }
];

// Роздача клієнтської частини (один порт — один origin, CORS не потрібен)
app.use(express.static(path.join(__dirname, 'public')));

// Список; з ?category=... фільтрація на сервері
app.get('/api/transactions', (req, res) => {
    const { category } = req.query;
    if (typeof category === 'string') {
        return res.json(transactions.filter((t) => t.category === category));
    }
    res.json(transactions);
});

// Невідомий шлях API → 404 з JSON
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Не знайдено' });
});

app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));