let dataPoints = [];
let chart = null;

const dom = {
    form: document.getElementById('dataForm'),
    xInput: document.getElementById('xValue'),
    yInput: document.getElementById('yValue'),
    bulkInput: document.getElementById('bulkInput'),
    addBulkBtn: document.getElementById('addBulk'),
    loadSampleBtn: document.getElementById('loadSample'),
    clearAllBtn: document.getElementById('clearAll'),
    toggleConnection: document.getElementById('toggleConnection'),
    toggleTrend: document.getElementById('toggleTrend'),
    toggleGrid: document.getElementById('toggleGrid'),
    tableBody: document.getElementById('tableBody'),
    totalPoints: document.getElementById('totalPoints'),
    meanX: document.getElementById('meanX'),
    meanY: document.getElementById('meanY'),
    corrR: document.getElementById('corrR'),
    equationText: document.getElementById('equationText'),
    r2Value: document.getElementById('r2Value'),
    minX: document.getElementById('minX'),
    maxX: document.getElementById('maxX'),
    minY: document.getElementById('minY'),
    maxY: document.getElementById('maxY')
};

function toNumber(value) {
    const normalized = String(value).trim().replace(',', '.');
    return Number.parseFloat(normalized);
}

function fmt(value, decimals = 3) {
    if (!Number.isFinite(value)) return '0';
    return value.toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function parseBulkInput(rawText) {
    const lines = rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    const parsed = [];

    for (const line of lines) {
        const parts = line.split(/[;,\s]+/).filter(Boolean);
        if (parts.length < 2) {
            continue;
        }

        const x = toNumber(parts[0]);
        const y = toNumber(parts[1]);

        if (Number.isFinite(x) && Number.isFinite(y)) {
            parsed.push({ x, y });
        }
    }

    return parsed;
}

function getRegression(points) {
    if (points.length < 2) {
        return { slope: 0, intercept: 0, r: 0, r2: 0, trendLine: [] };
    }

    const n = points.length;
    const sumX = points.reduce((acc, p) => acc + p.x, 0);
    const sumY = points.reduce((acc, p) => acc + p.y, 0);
    const sumXY = points.reduce((acc, p) => acc + (p.x * p.y), 0);
    const sumX2 = points.reduce((acc, p) => acc + (p.x * p.x), 0);
    const sumY2 = points.reduce((acc, p) => acc + (p.y * p.y), 0);

    const denominator = (n * sumX2) - (sumX * sumX);
    if (denominator === 0) {
        return { slope: 0, intercept: sumY / n, r: 0, r2: 0, trendLine: [] };
    }

    const slope = ((n * sumXY) - (sumX * sumY)) / denominator;
    const intercept = (sumY - (slope * sumX)) / n;

    const corrDenominator = Math.sqrt(
        ((n * sumX2) - (sumX * sumX)) *
        ((n * sumY2) - (sumY * sumY))
    );

    const r = corrDenominator === 0 ? 0 : (((n * sumXY) - (sumX * sumY)) / corrDenominator);
    const r2 = r * r;

    const sortedByX = [...points].sort((a, b) => a.x - b.x);
    const minX = sortedByX[0].x;
    const maxX = sortedByX[sortedByX.length - 1].x;

    const trendLine = [
        { x: minX, y: (slope * minX) + intercept },
        { x: maxX, y: (slope * maxX) + intercept }
    ];

    return { slope, intercept, r, r2, trendLine };
}

function computeBasicStats(points) {
    if (points.length === 0) {
        return {
            total: 0,
            meanX: 0,
            meanY: 0,
            minX: 0,
            maxX: 0,
            minY: 0,
            maxY: 0
        };
    }

    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);

    const total = points.length;
    const meanX = xs.reduce((acc, v) => acc + v, 0) / total;
    const meanY = ys.reduce((acc, v) => acc + v, 0) / total;

    return {
        total,
        meanX,
        meanY,
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys)
    };
}

function initChart() {
    const ctx = document.getElementById('scatterChart').getContext('2d');

    chart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Puntos',
                    data: [],
                    showLine: false,
                    pointRadius: 6,
                    pointHoverRadius: 9,
                    pointBackgroundColor: 'rgba(14, 165, 166, 0.85)',
                    pointBorderColor: 'rgba(8, 47, 73, 1)',
                    pointBorderWidth: 1.8
                },
                {
                    label: 'Conexion',
                    data: [],
                    showLine: true,
                    pointRadius: 0,
                    borderWidth: 2,
                    borderDash: [7, 5],
                    borderColor: 'rgba(249, 115, 22, 0.9)',
                    tension: 0.24
                },
                {
                    label: 'Tendencia lineal',
                    data: [],
                    showLine: true,
                    pointRadius: 0,
                    borderWidth: 3,
                    borderColor: 'rgba(225, 29, 72, 0.9)',
                    tension: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        font: {
                            family: 'IBM Plex Sans',
                            weight: '700',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleFont: { family: 'IBM Plex Sans', weight: '700' },
                    bodyFont: { family: 'IBM Plex Sans', weight: '500' },
                    callbacks: {
                        label(context) {
                            return `x: ${fmt(context.parsed.x, 4)} | y: ${fmt(context.parsed.y, 4)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    title: {
                        display: true,
                        text: 'Eje X',
                        font: { family: 'Sora', weight: '700', size: 14 }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.22)'
                    },
                    ticks: {
                        font: { family: 'IBM Plex Sans' }
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Eje Y',
                        font: { family: 'Sora', weight: '700', size: 14 }
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.22)'
                    },
                    ticks: {
                        font: { family: 'IBM Plex Sans' }
                    }
                }
            },
            animation: {
                duration: 500,
                easing: 'easeOutQuart'
            }
        }
    });
}

function updateChart() {
    const sorted = [...dataPoints].sort((a, b) => a.x - b.x);
    const regression = getRegression(dataPoints);

    chart.data.datasets[0].data = dataPoints;
    chart.data.datasets[1].data = sorted;
    chart.data.datasets[2].data = regression.trendLine;

    chart.data.datasets[1].hidden = !dom.toggleConnection.checked;
    chart.data.datasets[2].hidden = !dom.toggleTrend.checked;

    chart.options.scales.x.grid.display = dom.toggleGrid.checked;
    chart.options.scales.y.grid.display = dom.toggleGrid.checked;

    chart.update();

    dom.equationText.textContent = `Ecuacion: y = ${fmt(regression.slope)}x + ${fmt(regression.intercept)}`;
    dom.r2Value.textContent = fmt(regression.r2, 4);
}

function updateTable() {
    if (dataPoints.length === 0) {
        dom.tableBody.innerHTML = `
            <tr class="empty-row">
                <td colspan="4">Aun no hay puntos cargados.</td>
            </tr>
        `;
        return;
    }

    dom.tableBody.innerHTML = dataPoints
        .map((point, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${fmt(point.x, 4)}</td>
                <td>${fmt(point.y, 4)}</td>
                <td><button class="btn-row-delete" data-index="${index}">Eliminar</button></td>
            </tr>
        `)
        .join('');
}

function updateStats() {
    const basic = computeBasicStats(dataPoints);
    const regression = getRegression(dataPoints);

    if (dom.totalPoints) dom.totalPoints.textContent = String(basic.total);
    if (dom.meanX) dom.meanX.textContent = fmt(basic.meanX);
    if (dom.meanY) dom.meanY.textContent = fmt(basic.meanY);
    if (dom.corrR) dom.corrR.textContent = fmt(regression.r, 4);

    if (dom.minX) dom.minX.textContent = fmt(basic.minX);
    if (dom.maxX) dom.maxX.textContent = fmt(basic.maxX);
    if (dom.minY) dom.minY.textContent = fmt(basic.minY);
    if (dom.maxY) dom.maxY.textContent = fmt(basic.maxY);
}

function refreshAll() {
    updateChart();
    updateTable();
    updateStats();
}

function addPoint(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return false;
    }

    dataPoints.push({ x, y });
    refreshAll();
    return true;
}

function addBulkPoints(rawText) {
    const parsed = parseBulkInput(rawText);
    if (parsed.length === 0) {
        return 0;
    }

    dataPoints = dataPoints.concat(parsed);
    refreshAll();
    return parsed.length;
}

function clearAllPoints() {
    dataPoints = [];
    refreshAll();
}

function bindEvents() {
    dom.form.addEventListener('submit', (event) => {
        event.preventDefault();
        const x = toNumber(dom.xInput.value);
        const y = toNumber(dom.yInput.value);

        const added = addPoint(x, y);
        if (added) {
            dom.xInput.value = '';
            dom.yInput.value = '';
            dom.xInput.focus();
        }
    });

    dom.addBulkBtn.addEventListener('click', () => {
        const added = addBulkPoints(dom.bulkInput.value);
        if (added > 0) {
            dom.bulkInput.value = '';
        }
    });

    dom.loadSampleBtn.addEventListener('click', () => {
        const samples = [
            { x: 2, y: 3 },
            { x: 4, y: 5.5 },
            { x: 6, y: 7.5 },
            { x: 8, y: 10.2 },
            { x: 10, y: 11.5 },
            { x: 12, y: 14.4 },
            { x: 14, y: 16.1 },
            { x: 16, y: 19 }
        ];

        dataPoints = samples;
        refreshAll();
    });

    dom.clearAllBtn.addEventListener('click', () => {
        if (dataPoints.length === 0) return;
        const ok = window.confirm('Se eliminaran todos los puntos. Deseas continuar?');
        if (ok) {
            clearAllPoints();
        }
    });

    dom.toggleConnection.addEventListener('change', updateChart);
    dom.toggleTrend.addEventListener('change', updateChart);
    dom.toggleGrid.addEventListener('change', updateChart);

    dom.tableBody.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        if (target.matches('.btn-row-delete')) {
            const index = Number.parseInt(target.dataset.index || '-1', 10);
            if (index >= 0 && index < dataPoints.length) {
                dataPoints.splice(index, 1);
                refreshAll();
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initChart();
    bindEvents();
    refreshAll();
});
