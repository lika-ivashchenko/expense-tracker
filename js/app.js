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

const RECENT_LIMIT = 10;

// Маршрути: патерн адреси → ім'я подання, яке показує шаблон (v-if/v-show у #app)
const routes = [
    { path: '/', view: 'home' },
    { path: '/category/:category', view: 'category' },
    { path: '/stats', view: 'stats' }
];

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
        note: String,
        removable: Boolean
    },
    emits: ['remove'],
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
        href() {
            return categoryHref(this.category);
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
                <a class="cat" :class="'cat--' + categoryKey" :href="href">{{ categoryLabel }}</a>
                <button v-if="removable" type="button" class="btn-remove" @click="$emit('remove')">Видалити</button>
            </p>
            <time class="transaction__date" :datetime="date">{{ formattedDate }}</time>
            <span class="amount" :class="isIncome ? 'amount--income' : 'amount--expense'">
                {{ amount.toFixed(2) }} грн ({{ type }})
            </span>
            <p v-if="note" class="transaction__note">{{ note }}</p>
        </li>`
};

const TransactionList = {
    components: { ExpenseRow },
    props: { items: { type: Array, required: true } },
    emits: ['remove'],
    template: `
        <ul class="transactions">
            <expense-row
                v-for="item in items"
                :key="item.id"
                :amount="item.amount"
                :type="item.type"
                :category="item.category"
                :name="item.name"
                :date="item.date"
                :note="item.note"
                :removable="item.source !== 'api'"
                @remove="$emit('remove', item.id)"
            ></expense-row>
        </ul>`
};

const emptyForm = () => ({ name: '', amount: '', type: '', category: '', date: todayISO() });

Vue.createApp({
    components: { TransactionList },
    data() {
        return {
            route: { view: 'home', params: {} },
            ready: false,
            stored: [],
            remote: [],
            loading: false,
            loadError: '',
            storageError: '',
            activeSlice: null,
            form: emptyForm(),
            converter: { amount: '', from: 'UAH', to: 'USD', result: '', error: '', busy: false }
        };
    },
    computed: {
        operations() {
            return [...this.remote, ...[...this.stored].reverse()];
        },
        recent() {
            return this.operations.slice(0, RECENT_LIMIT);
        },
        categoryItems() {
            const { category } = this.route.params;
            return this.stored
                .filter(op => op.type === 'витрата' && op.category === category)
                .reverse();
        },
        categoryTitle() {
            const { category } = this.route.params;
            return categoryNames[category] ?? category;
        },
        categorySum() {
            return this.categoryItems.reduce((sum, op) => sum + op.amount, 0);
        },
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
        categoryTotals() {
            const sums = new Map();
            for (const item of this.stored) {
                if (item.type !== 'витрата') continue;
                sums.set(item.category, (sums.get(item.category) ?? 0) + item.amount);
            }
            return [...sums]
                .map(([category, sum]) => ({
                    category,
                    sum,
                    key: Object.hasOwn(categoryNames, category) ? category : 'other',
                    label: categoryNames[category] ?? category,
                    href: categoryHref(category)
                }))
                .sort((a, b) => b.sum - a.sum);
        },
        // Власні категорії зливаються в «Інше», щоб кожен сектор мав свій колір
        chartData() {
            const byKey = new Map();
            for (const row of this.categoryTotals) {
                const slice = byKey.get(row.key) ?? {
                    label: categoryNames[row.key],
                    color: categoryColors[row.key],
                    sum: 0
                };
                slice.sum += row.sum;
                byKey.set(row.key, slice);
            }
            return [...byKey.values()].sort((a, b) => b.sum - a.sum);
        },
        hint() {
            const slice = this.activeSlice;
            return slice
                ? `${slice.label}: ${slice.sum.toFixed(2)} грн (${slice.percent.toFixed(1)}%)`
                : 'Наведіть курсор на сектор';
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
    watch: {
        chartData(slices) {
            this.chart.setData(slices);
        },
        'route.view'(view) {
            if (view === 'stats') this.$nextTick(() => this.chart.replay());
        }
    },
    methods: {
        async refreshStored() {
            this.stored = await getAllItems();
        },
        async initStorage() {
            try {
                await migrateFromLocalStorage();
                await this.refreshStored();
            } catch (error) {
                this.storageError = 'IndexedDB недоступна (можливо, увімкнено приватний режим). Операції не буде збережено.';
                console.error(error);
            } finally {
                this.ready = true;
            }
        },
        async addOperation() {
            const { name, amount, type, date } = this.form;
            const category = resolveCategory(this.form.category);
            if (!name || !category || amount <= 0) return;

            try {
                await addItem({ name, category, date, amount, type });
                await this.refreshStored();
                this.storageError = '';
                this.form = emptyForm();
            } catch (error) {
                this.storageError = 'Не вдалося зберегти операцію.';
                console.error(error);
            }
        },
        async removeOperation(id) {
            try {
                await deleteItem(id);
                await this.refreshStored();
                this.storageError = '';
            } catch (error) {
                this.storageError = 'Не вдалося видалити операцію.';
                console.error(error);
            }
        },
        async loadOperations() {
            this.loading = true;
            this.loadError = '';

            try {
                const comments = await fetchComments();
                this.remote = comments.map(commentToOperation);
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
        },
        replayChart() {
            this.chart.replay();
        }
    },
    mounted() {
        this.chart = createPieChart(this.$refs.chartCanvas, slice => {
            this.activeSlice = slice;
        });
        createRouter(routes, route => {
            this.route = route;
        });
        this.initStorage();
        this.loadOperations();
    },
    beforeUnmount() {
        this.chart.destroy();
    }
}).mount('#app');
