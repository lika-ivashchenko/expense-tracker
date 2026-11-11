// Vue 3: шаблони пишуться прямо в HTML, тому розмітку трекера не довелося переписувати під JSX і Babel
const categoryNames = {
    food: 'Їжа та продукти',
    transport: 'Транспорт',
    entertainment: 'Розваги та відпочинок',
    health: "Здоров'я та аптека",
    shopping: 'Одяг та шопінг',
    housing: 'Комунальні / Житло',
    other: 'Інше',
    income: 'Дохід'
};

const states = {
    good: { emoji: '😄', text: 'Усе під контролем' },
    warn: { emoji: '😐', text: 'Витрати зростають' },
    bad: { emoji: '☠️', text: 'Перевитрата' }
};

const formatMoney = (value, currency) =>
    new Intl.NumberFormat('uk-UA', { style: 'currency', currency }).format(value);

// Повертає ключ категорії зі списку відомих; для власної назви лишає введений текст
function resolveCategory(text) {
    const lower = text.toLowerCase();
    const key = Object.keys(categoryNames).find(k => categoryNames[k].toLowerCase() === lower);
    return key || text;
}

const ExpenseRow = {
    props: {
        amount: { type: Number, required: true },
        type: { type: String, required: true },
        category: { type: String, required: true },
        name: String,
        date: String,
        note: String
    },
    computed: {
        isIncome() {
            return this.type === 'дохід';
        },
        categoryKey() {
            return Object.hasOwn(categoryNames, this.category) ? this.category : 'other';
        },
        categoryLabel() {
            return categoryNames[this.category] ?? this.category;
        },
        formattedDate() {
            const [year, month, day] = this.date.split('-');
            return `${day}.${month}.${year}`;
        }
    },
    template: `
        <li class="transaction" :class="isIncome ? 'income' : 'expense'" :data-amount="isIncome ? amount : -amount">
            <h3 class="transaction__name">{{ name }}</h3>
            <p class="transaction__category">
                <span class="cat" :class="'cat--' + categoryKey">{{ categoryLabel }}</span>
            </p>
            <time class="transaction__date" :datetime="date">{{ formattedDate }}</time>
            <span class="amount" :class="isIncome ? 'amount--income' : 'amount--expense'">
                {{ amount.toFixed(2) }} грн ({{ type }})
            </span>
            <p v-if="note" class="transaction__note">{{ note }}</p>
        </li>`
};

let nextId = 6;

const emptyForm = () => ({ name: '', amount: '', type: '', category: '', date: todayISO() });

Vue.createApp({
    components: { ExpenseRow },
    data() {
        return {
            operations: [
                { id: 1, name: 'Зарплата', category: 'income', date: '2026-09-15', amount: 35000, type: 'дохід' },
                { id: 2, name: 'Покупка продуктів', category: 'food', date: '2026-09-14', amount: 530, type: 'витрата' },
                { id: 3, name: 'Проїзд у транспорті', category: 'transport', date: '2026-09-14', amount: 30, type: 'витрата' },
                { id: 4, name: 'Квиток у кіно', category: 'entertainment', date: '2026-09-13', amount: 200, type: 'витрата' },
                { id: 5, name: 'Купівля вітамінів', category: 'health', date: '2026-09-12', amount: 470, type: 'витрата' }
            ],
            loading: false,
            loadError: '',
            form: emptyForm(),
            converter: { amount: '', from: 'UAH', to: 'USD', result: '', error: '', busy: false }
        };
    },
    computed: {
        balance() {
            return this.operations.reduce(
                (sum, op) => (op.type === 'дохід' ? sum + op.amount : sum - op.amount),
                0
            );
        },
        income() {
            return this.operations
                .filter(op => op.type === 'дохід')
                .reduce((sum, op) => sum + op.amount, 0);
        },
        expense() {
            return this.operations
                .filter(op => op.type === 'витрата')
                .reduce((sum, op) => sum + op.amount, 0);
        },
        percent() {
            if (this.income > 0) return (this.balance / this.income) * 100;
            return this.expense > 0 ? -1 : 100;
        },
        state() {
            if (this.percent < 15) return 'bad';
            if (this.percent <= 50) return 'warn';
            return 'good';
        },
        status() {
            return states[this.state];
        },
        barWidth() {
            return Math.max(0, Math.min(100, this.percent)) + '%';
        },
        amountError() {
            const invalid = this.form.amount !== '' && Number(this.form.amount) <= 0;
            return invalid ? 'Сума має бути більшою за нуль' : '';
        }
    },
    methods: {
        addOperation() {
            const { name, amount, type, date } = this.form;
            const category = resolveCategory(this.form.category);
            if (!name || !category || amount <= 0) return;

            this.operations.unshift({ id: nextId++, name, category, date, amount, type });
            this.form = emptyForm();
        },
        async loadOperations() {
            this.loading = true;
            this.loadError = '';

            try {
                const comments = await fetchComments();
                const local = this.operations.filter(item => item.source !== 'api');
                this.operations = [...comments.map(commentToOperation), ...local];
            } catch (error) {
                this.loadError = 'Не вдалося завантажити операції. Спробуйте пізніше.';
                console.error(error);
            } finally {
                this.loading = false;
            }
        },
        async convert() {
            const { amount, from, to } = this.converter;

            this.converter.busy = true;
            this.converter.error = '';
            this.converter.result = 'Завантаження…';

            try {
                const rate = await fetchRate(from, to);
                this.converter.result = `${formatMoney(amount, from)} = ${formatMoney(amount * rate, to)} (курс: 1 ${from} = ${rate} ${to})`;
            } catch (error) {
                this.converter.result = '';
                this.converter.error = 'Не вдалося отримати курс валют. Спробуйте пізніше.';
                console.error(error);
            } finally {
                this.converter.busy = false;
            }
        }
    },
    mounted() {
        this.loadOperations();
    }
}).mount('#app'); 
