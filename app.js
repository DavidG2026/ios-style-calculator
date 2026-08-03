(() => {
  const expressionEl = document.getElementById('expression');
  const resultEl = document.getElementById('result');

  let current = '0';
  let previous = null;
  let operator = null;
  let awaitingOperand = false;
  let expressionText = '';

  const formatNumber = (value) => {
    if (value === '' || value === null || Number.isNaN(value)) return '0';
    const number = parseFloat(value);
    if (!Number.isFinite(number)) return 'Error';

    const text = String(value);
    if (text.includes('.') && text.endsWith('.')) {
      const parts = text.split('.');
      return `${Number(parts[0]).toLocaleString('en-US')}.`;
    }
    if (text.includes('.')) {
      const [intPart, decPart] = text.split('.');
      const formattedInt = Number(intPart).toLocaleString('en-US');
      return `${formattedInt}.${decPart}`;
    }
    return number.toLocaleString('en-US');
  };

  const updateDisplay = () => {
    resultEl.textContent = formatNumber(current);
    expressionEl.textContent = expressionText;
  };

  const inputNumber = (digit) => {
    if (awaitingOperand) {
      current = digit;
      awaitingOperand = false;
    } else {
      if (current.replace(/[^0-9]/g, '').length >= 9) return;
      current = current === '0' ? digit : current + digit;
    }
    updateDisplay();
  };

  const inputDecimal = () => {
    if (awaitingOperand) {
      current = '0.';
      awaitingOperand = false;
      updateDisplay();
      return;
    }
    if (!current.includes('.')) {
      current += '.';
    }
    updateDisplay();
  };

  const clear = () => {
    current = '0';
    previous = null;
    operator = null;
    awaitingOperand = false;
    expressionText = '';
    updateDisplay();
  };

  const toggleSign = () => {
    if (current === '0') return;
    current = current.startsWith('-') ? current.slice(1) : '-' + current;
    updateDisplay();
  };

  const percent = () => {
    const value = parseFloat(current) / 100;
    current = String(value);
    updateDisplay();
  };

  const calculate = (left, right, op) => {
    const a = parseFloat(left);
    const b = parseFloat(right);
    if (Number.isNaN(a) || Number.isNaN(b)) return 'Error';
    let result;
    switch (op) {
      case '+':
        result = a + b;
        break;
      case '-':
        result = a - b;
        break;
      case '*':
        result = a * b;
        break;
      case '/':
        result = b === 0 ? 'Error' : a / b;
        break;
      default:
        return 'Error';
    }
    if (result === 'Error') return 'Error';
    return String(parseFloat(result.toPrecision(12)));
  };

  const applyOperator = (nextOperator) => {
    const operatorSymbol = nextOperator === '*' ? '×' : nextOperator === '/' ? '÷' : nextOperator === '-' ? '−' : '+';

    if (operator && !awaitingOperand) {
      const result = calculate(previous, current, operator);
      if (result === 'Error') {
        current = 'Error';
        previous = null;
        operator = null;
        awaitingOperand = true;
        expressionText = '';
        updateDisplay();
        return;
      }
      previous = result;
      expressionText = `${formatNumber(result)} ${operatorSymbol}`;
    } else {
      previous = current;
      expressionText = `${formatNumber(current)} ${operatorSymbol}`;
    }

    current = '0';
    operator = nextOperator;
    awaitingOperand = true;
    updateDisplay();
  };

  const equals = () => {
    if (!operator || previous === null) return;
    const operatorSymbol = operator === '*' ? '×' : operator === '/' ? '÷' : operator === '-' ? '−' : '+';
    const result = calculate(previous, current, operator);
    expressionText = `${formatNumber(previous)} ${operatorSymbol} ${formatNumber(current)} =`;
    current = result;
    previous = null;
    operator = null;
    awaitingOperand = true;
    updateDisplay();
  };

  document.querySelector('.keypad').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const action = button.dataset.action;
    const value = button.dataset.value;

    if (current === 'Error' && action !== 'clear') {
      return;
    }

    switch (action) {
      case 'number':
        inputNumber(value);
        break;
      case 'decimal':
        inputDecimal();
        break;
      case 'operator':
        applyOperator(value);
        break;
      case 'equals':
        equals();
        break;
      case 'clear':
        clear();
        break;
      case 'sign':
        toggleSign();
        break;
      case 'percent':
        percent();
        break;
      default:
        break;
    }
  });

  updateDisplay();
})();
