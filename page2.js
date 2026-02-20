// Page 2 specific JavaScript - Analytics Dashboard

document.addEventListener('DOMContentLoaded', function() {
    initializeCharts();
    initializeFilters();
    animateStats();
});

// Initialize charts
function initializeCharts() {
    // Trend Chart
    const trendCanvas = document.getElementById('trendChart');
    if (trendCanvas) {
        const trendCtx = trendCanvas.getContext('2d');
        trendCanvas.width = trendCanvas.offsetWidth;
        trendCanvas.height = 300;

        // Sample data
        const trendData = [12, 15, 18, 14, 20, 22, 19, 25, 23, 21, 24, 26];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        drawLineChart(trendCtx, trendCanvas.width, trendCanvas.height, trendData, months, 'Weed Detections');
    }

    // Eco Score Chart
    const ecoCanvas = document.getElementById('ecoChart');
    if (ecoCanvas) {
        const ecoCtx = ecoCanvas.getContext('2d');
        ecoCanvas.width = ecoCanvas.offsetWidth;
        ecoCanvas.height = 300;

        // Sample data
        const ecoData = [8.5, 7.2, 9.1, 8.3, 7.8, 8.9, 9.2, 8.1];
        const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 'Week 7', 'Week 8'];

        drawBarChart(ecoCtx, ecoCanvas.width, ecoCanvas.height, ecoData, labels, 'Eco Score');
    }
}

// Draw line chart
function drawLineChart(ctx, width, height, data, labels, title) {
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxValue = Math.max(...data) * 1.2;
    const stepX = chartWidth / (data.length - 1);
    const stepY = chartHeight / maxValue;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw background
    ctx.fillStyle = '#f9f9f9';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }

    // Draw line
    ctx.strokeStyle = '#2d8659';
    ctx.lineWidth = 3;
    ctx.beginPath();
    data.forEach((value, index) => {
        const x = padding + stepX * index;
        const y = height - padding - (value * stepY);
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    ctx.stroke();

    // Draw points
    ctx.fillStyle = '#2d8659';
    data.forEach((value, index) => {
        const x = padding + stepX * index;
        const y = height - padding - (value * stepY);
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw labels
    ctx.fillStyle = '#666';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    labels.forEach((label, index) => {
        const x = padding + stepX * index;
        ctx.fillText(label, x, height - padding + 20);
    });

    // Draw Y-axis labels
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        const value = Math.round((maxValue / 5) * (5 - i));
        ctx.fillText(value.toString(), padding - 10, y + 4);
    }
}

// Draw bar chart
function drawBarChart(ctx, width, height, data, labels, title) {
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const maxValue = Math.max(...data) * 1.2;
    const barWidth = chartWidth / data.length - 10;
    const stepY = chartHeight / maxValue;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw background
    ctx.fillStyle = '#f9f9f9';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }

    // Draw bars
    const gradient = ctx.createLinearGradient(0, height - padding, 0, padding);
    gradient.addColorStop(0, '#4a9d6f');
    gradient.addColorStop(1, '#2d8659');

    data.forEach((value, index) => {
        const x = padding + (chartWidth / data.length) * index + 5;
        const barHeight = value * stepY;
        const y = height - padding - barHeight;

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, barHeight);

        // Draw value on top
        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(value.toFixed(1), x + barWidth / 2, y - 5);
    });

    // Draw labels
    ctx.fillStyle = '#666';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    labels.forEach((label, index) => {
        const x = padding + (chartWidth / data.length) * index + chartWidth / (data.length * 2);
        ctx.fillText(label, x, height - padding + 20);
    });

    // Draw Y-axis labels
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        const value = (maxValue / 5) * (5 - i);
        ctx.fillText(value.toFixed(1), padding - 10, y + 4);
    }
}

// Initialize filters
function initializeFilters() {
    const filterSelect = document.getElementById('filterSelect');
    const searchInput = document.getElementById('searchInput');
    const tableBody = document.getElementById('analyticsBody');

    if (filterSelect) {
        filterSelect.addEventListener('change', function() {
            filterTable();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', function() {
            filterTable();
        });
    }
}

// Filter table
function filterTable() {
    const filterValue = document.getElementById('filterSelect').value;
    const searchValue = document.getElementById('searchInput').value.toLowerCase();
    const rows = document.querySelectorAll('#analyticsBody tr');

    rows.forEach(row => {
        const date = row.cells[0].textContent;
        const image = row.cells[1].textContent.toLowerCase();
        const weeds = row.cells[2].textContent;
        const density = row.cells[3].textContent;
        const height = row.cells[4].textContent;
        const score = row.cells[5].textContent;

        let showRow = true;

        // Apply date filter
        if (filterValue !== 'all') {
            const rowDate = new Date(date);
            const now = new Date();
            let daysDiff = 0;

            if (filterValue === 'today') {
                daysDiff = Math.floor((now - rowDate) / (1000 * 60 * 60 * 24));
                showRow = daysDiff === 0;
            } else if (filterValue === 'week') {
                daysDiff = Math.floor((now - rowDate) / (1000 * 60 * 60 * 24));
                showRow = daysDiff <= 7;
            } else if (filterValue === 'month') {
                daysDiff = Math.floor((now - rowDate) / (1000 * 60 * 60 * 24));
                showRow = daysDiff <= 30;
            }
        }

        // Apply search filter
        if (showRow && searchValue) {
            const searchText = `${image} ${weeds} ${density} ${height} ${score}`.toLowerCase();
            showRow = searchText.includes(searchValue);
        }

        row.style.display = showRow ? '' : 'none';
    });
}

// Animate stats on page load
function animateStats() {
    const stats = [
        { element: document.getElementById('totalDetections'), target: 1247 },
        { element: document.getElementById('avgAccuracy'), target: 94.5, suffix: '%' },
        { element: document.getElementById('avgEcoScore'), target: 8.2 }
    ];

    stats.forEach(stat => {
        if (stat.element) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateValue(stat.element, 0, stat.target, 2000, stat.suffix || '');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.5 });

            observer.observe(stat.element);
        }
    });
}

function animateValue(element, start, end, duration, suffix = '') {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const current = progress * (end - start) + start;
        element.textContent = current.toFixed(suffix === '%' ? 1 : 0) + suffix;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            element.textContent = end.toFixed(suffix === '%' ? 1 : 0) + suffix;
        }
    };
    window.requestAnimationFrame(step);
}

// Update charts on window resize
let resizeTimeout;
window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        initializeCharts();
    }, 250);
});
