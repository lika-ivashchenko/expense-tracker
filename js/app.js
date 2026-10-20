const form = document.querySelector('#add-transaction form');
const card = document.querySelector('#summary-balance');
const dateInput = document.querySelector('#transaction-date');
 
const states = {
    good: { emoji: '😄', text: 'Усе під контролем' },
    warn: { emoji: '😐', text: 'Витрати зростають' },
    bad: { emoji: '☠️', text: 'Перевитрата' }
};
 
// Оновлює картку балансу (емодзі, статус, смугу) за даними масиву operations
function updateBalance() {
    const { balance, income, expense } = calculateTotals(operations);
 
    let percent = 100;
    if (income > 0) percent = (balance / income) * 100;
    else if (expense > 0) percent = -1;
 
    let state = 'good';
    if (percent < 15) state = 'bad';
    else if (percent <= 50) state = 'warn';
 
    card.dataset.state = state;
    card.querySelector('.balance__mood').textContent = states[state].emoji;
    card.querySelector('.balance__status').textContent = states[state].text;
    card.querySelector('.balance__bar span').style.width = Math.max(0, Math.min(100, percent)) + '%';
    card.querySelector('.balance__spent').innerHTML =
        `Витрачено <strong>${expense.toFixed(2)}</strong> із <strong>${income.toFixed(2)}</strong> грн`;
}
 
form.addEventListener('submit', event => {
    event.preventDefault();
 
    const name = form.elements.name.value.trim();
    const amount = Number(form.elements.amount.value);
    const category = form.elements.category.value;
    const date = form.elements.date.value;
    if (!name || !amount) return;
 
    operations.unshift({
        name,
        category,
        date,
        amount,
        type: category === 'income' ? 'дохід' : 'витрата'
    });
 
    renderOperations(operations);
    updateBalance();
    form.reset();
    dateInput.valueAsDate = new Date();
});
 
dateInput.valueAsDate = new Date();
updateBalance();
 