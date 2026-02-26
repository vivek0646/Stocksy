// Line chart
const ctx1 = document.getElementById('mainChart').getContext('2d');
new Chart(ctx1, {
  type: 'line',
  data: {
    labels: ['10:00','10:05','10:10','10:15','10:20','10:25'],
    datasets: [{
      label: 'EUR/USD',
      data: [1.12,1.13,1.14,1.13,1.15,1.16],
      borderColor: '#2ecc71',
      fill: false,
      tension: 0.3
    }]
  },
  options: { responsive: true, plugins: { legend: { display: false } } }
});

// Candlestick-like chart (using bar as mock)
const ctx2 = document.getElementById('candlestickChart').getContext('2d');
new Chart(ctx2, {
  type: 'bar',
  data: {
    labels: ['Mon','Tue','Wed','Thu','Fri'],
    datasets: [{
      label: 'ETH',
      data: [200,210,215,220,230],
      backgroundColor: '#3498db'
    }]
  },
  options: { responsive: true, plugins: { legend: { display: false } } }
});