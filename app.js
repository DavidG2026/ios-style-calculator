(() => {
  const expressionEl = document.getElementById('expression');
  const resultEl = document.getElementById('result');
  const clearButton = document.querySelector('button[data-action="clear"]');

  let current = '0';
  let previous = null;
  let operator = null;
  let awaitingOperand = false;
  let expressionText = '';
  let lastOperand = null;
  let lastOperator = null;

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

  const operatorLabel = (op) => {
    if (op === '*') return 'multiply';
    if (op === '/') return 'divide';
    if (op === '-') return 'subtract';
    if (op === '+') return 'add';
    return op;
  };

  const operatorSymbol = (op) => {
    if (op === '*') return '×';
    if (op === '/') return '÷';
    if (op === '-') return '−';
    return '+';
  };

  const announce = (message) => {
    resultEl.setAttribute('aria-label', message);
  };

  const updateClearLabel = () => {
    const isClear = current === '0' && !previous;
    clearButton.textContent = isClear ? 'AC' : 'C';
    clearButton.setAttribute('aria-label', isClear ? 'All clear' : 'Clear entry');
  };

  const updateDisplay = () => {
    resultEl.textContent = formatNumber(current);
    expressionEl.textContent = expressionText;
    updateClearLabel();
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
    announce(`${digit}`);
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
    announce('decimal point');
  };

  const clear = () => {
    const isClear = current === '0' && !previous;
    current = '0';
    previous = null;
    operator = null;
    awaitingOperand = false;
    expressionText = '';
    lastOperand = null;
    lastOperator = null;
    updateDisplay();
    announce(isClear ? 'all clear' : 'entry cleared');
  };

  const toggleSign = () => {
    if (current === '0' || current === 'Error') return;
    current = current.startsWith('-') ? current.slice(1) : '-' + current;
    updateDisplay();
    announce(current.startsWith('-') ? 'negative' : 'positive');
  };

  const percent = () => {
    if (current === 'Error') return;
    let result;
    if (previous !== null && operator) {
      const currentVal = parseFloat(current);
      const previousVal = parseFloat(previous);
      switch (operator) {
        case '+':
          result = previousVal + previousVal * currentVal / 100;
          break;
        case '-':
          result = previousVal - previousVal * currentVal / 100;
          break;
        case '*':
          result = previousVal * (currentVal / 100);
          break;
        case '/':
          result = currentVal === 0 ? 'Error' : previousVal / (currentVal / 100);
          break;
        default:
          result = parseFloat(current) / 100;
      }
      expressionText = `${formatNumber(previous)} ${operatorSymbol(operator)} ${formatNumber(current)}% =`;
      operator = null;
      previous = null;
    } else {
      result = parseFloat(current) / 100;
    }

    current = result === 'Error' ? 'Error' : String(parseFloat(result.toPrecision(12)));
    lastOperand = null;
    lastOperator = null;
    awaitingOperand = true;
    updateDisplay();
    announce(`${formatNumber(current)} percent`);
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
    const nextSymbol = operatorSymbol(nextOperator);

    if (operator && !awaitingOperand) {
      const result = calculate(previous, current, operator);
      if (result === 'Error') {
        current = 'Error';
        previous = null;
        operator = null;
        awaitingOperand = true;
        expressionText = '';
        updateDisplay();
        announce('error');
        return;
      }
      expressionText = `${expressionText} ${formatNumber(current)} ${nextSymbol}`;
      previous = result;
    } else {
      previous = current;
      expressionText = `${formatNumber(current)} ${nextSymbol}`;
    }

    current = '0';
    operator = nextOperator;
    awaitingOperand = true;
    updateDisplay();
    announce(`${operatorLabel(nextOperator)} ${formatNumber(previous)}`);
  };

  const equals = () => {
    if (current === 'Error') return;

    if (!operator) {
      if (!lastOperator || lastOperand === null) return;
      const opSymbol = operatorSymbol(lastOperator);
      const result = calculate(current, lastOperand, lastOperator);
      expressionText = `${formatNumber(current)} ${opSymbol} ${formatNumber(lastOperand)} =`;
      current = result;
      updateDisplay();
      announce(current === 'Error' ? 'error' : `${formatNumber(current)}`);
      return;
    }

    const opSymbol = operatorSymbol(operator);
    const result = calculate(previous, current, operator);
    expressionText = `${expressionText} ${formatNumber(current)} =`;
    lastOperand = parseFloat(current);
    lastOperator = operator;
    current = result;
    previous = null;
    operator = null;
    awaitingOperand = true;
    updateDisplay();
    announce(current === 'Error' ? 'error' : `${formatNumber(current)}`);
  };

  const inputAction = (action, value) => {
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
  };

  document.querySelector('.keypad').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    inputAction(button.dataset.action, button.dataset.value);
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key;
    if (!key) return;

    const map = [
      { keys: ['0','1','2','3','4','5','6','7','8','9'], action: 'number', getValue: (key) => key},
      { keys: ['.'], action: 'decimal', getValue: () => '.'},
      { keys: ['+', '-', '*', '/'], action: 'operator', getValue: (key) => key},
      { keys: ['Enter', '='], action: 'equals'},
      { keys: ['Escape', 'Delete'], action: 'clear'},
      { keys: ['%'], action: 'percent'},
      { keys: ['Backspace'], action: 'backspace'},
    ];

    const matched = map.find((item) => item.keys.includes(key));
    if (!matched) return;

    event.preventDefault();

    if (matched.action === 'backspace') {
      if (current === 'Error' || awaitingOperand) return;
      current = current.length > 1 ? current.slice(0, -1) : '0';
      if (current === '-') current = '0';
      updateDisplay();
      announce(current);
      return;
    }

    inputAction(matched.action, matched.getValue ? matched.getValue(key) : undefined);
  });

  updateDisplay();
})();
