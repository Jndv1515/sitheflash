const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3002;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

// In-memory cache
let dataCache = null;
let lastModified = 0;

// Initialize data file
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ stacks: [] }));
}

const readData = () => {
  const stats = fs.statSync(DATA_FILE);
  if (!dataCache || stats.mtimeMs > lastModified) {
    dataCache = JSON.parse(fs.readFileSync(DATA_FILE));
    lastModified = stats.mtimeMs;
  }
  return dataCache;
};

const writeData = (data) => {
  dataCache = data;
  lastModified = Date.now();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// Routes
app.get('/api/stacks', (req, res) => {
  const data = readData();
  res.json(data.stacks);
});

app.post('/api/stacks', (req, res) => {
  const data = readData();
  const iconIndex = Math.floor(Math.random() * 6); // Random icon 0-5
  const newStack = {
    _id: Date.now().toString(),
    name: req.body.name,
    iconIndex: iconIndex,
    cards: []
  };
  data.stacks.push(newStack);
  writeData(data);
  res.json(newStack);
});

app.get('/api/stacks/:id', (req, res) => {
  const data = readData();
  const stack = data.stacks.find(s => s._id === req.params.id);
  res.json(stack);
});

app.delete('/api/stacks/:id', (req, res) => {
  const data = readData();
  data.stacks = data.stacks.filter(s => s._id !== req.params.id);
  writeData(data);
  res.json({ message: 'Stack deleted' });
});

app.post('/api/stacks/:id/cards', (req, res) => {
  const data = readData();
  const stack = data.stacks.find(s => s._id === req.params.id);
  if (stack) {
    const newCard = {
      _id: Date.now().toString(),
      front: req.body.front,
      back: req.body.back
    };
    stack.cards.push(newCard);
    writeData(data);
    res.json(stack);
  } else {
    res.status(404).json({ error: 'Stack not found' });
  }
});

app.put('/api/cards/:cardId', (req, res) => {
  const data = readData();
  let cardFound = false;
  
  data.stacks.forEach(stack => {
    const cardIndex = stack.cards.findIndex(card => card._id === req.params.cardId);
    if (cardIndex !== -1) {
      stack.cards[cardIndex] = {
        ...stack.cards[cardIndex],
        front: req.body.front,
        back: req.body.back
      };
      cardFound = true;
    }
  });
  
  if (cardFound) {
    writeData(data);
    res.json({ message: 'Card updated' });
  } else {
    res.status(404).json({ error: 'Card not found' });
  }
});

app.delete('/api/cards/:cardId', (req, res) => {
  const data = readData();
  let cardFound = false;
  
  data.stacks.forEach(stack => {
    const cardIndex = stack.cards.findIndex(card => card._id === req.params.cardId);
    if (cardIndex !== -1) {
      stack.cards.splice(cardIndex, 1);
      cardFound = true;
    }
  });
  
  if (cardFound) {
    writeData(data);
    res.json({ message: 'Card deleted' });
  } else {
    res.status(404).json({ error: 'Card not found' });
  }
});

app.listen(PORT, '192.168.18.38', () => {
  console.log(`Server running on http://192.168.18.38:${PORT}`);
});