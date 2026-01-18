// QLily - European Options Pricing Platform
// JavaScript for interactive charts and calculations

// =================================
// Global State
// =================================
const state = {
    S0: 100,
    K: 100,
    T: 1,
    r: 0.05,
    sigma: 0.2,
    option_type: 'call',
    method: 'bs',
    n_simulations: 10000
};

// =================================
// DOM Ready
// =================================
document.addEventListener('DOMContentLoaded', function () {
    initializeSliders();
    initializeButtons();
    initializeForm();

    // Initial calculation
    calculateAndUpdate();
});

// =================================
// Slider Initialization
// =================================
function initializeSliders() {
    const sliders = [
        { id: 'S0', formatter: (v) => parseFloat(v).toFixed(2) },
        { id: 'K', formatter: (v) => parseFloat(v).toFixed(2) },
        { id: 'T', formatter: (v) => parseFloat(v).toFixed(2) },
        { id: 'r', formatter: (v) => (parseFloat(v) * 100).toFixed(2) + '%' },
        { id: 'sigma', formatter: (v) => (parseFloat(v) * 100).toFixed(2) + '%' }
    ];

    sliders.forEach(({ id, formatter }) => {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(`${id}-value`);

        slider.addEventListener('input', function () {
            const value = parseFloat(this.value);
            state[id] = value;
            valueDisplay.textContent = formatter(value);
        });

        // Set initial value
        valueDisplay.textContent = formatter(slider.value);
    });

    // Monte Carlo simulations input
    const mcInput = document.getElementById('n_simulations');
    if (mcInput) {
        mcInput.addEventListener('input', function () {
            state.n_simulations = parseInt(this.value);
        });
    }
}

// =================================
// Button Initialization
// =================================
function initializeButtons() {
    // Option Type buttons
    const typeButtons = document.querySelectorAll('.type-btn');
    typeButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            typeButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            state.option_type = this.dataset.type;
            document.getElementById('option_type').value = this.dataset.type;
        });
    });

    // Method buttons
    const methodButtons = document.querySelectorAll('.method-btn');
    const mcGroup = document.getElementById('mc-simulations-group');

    methodButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            methodButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            state.method = this.dataset.method;
            document.getElementById('method').value = this.dataset.method;

            // Show/hide Monte Carlo simulations input
            if (this.dataset.method === 'mc') {
                mcGroup.style.display = 'block';
            } else {
                mcGroup.style.display = 'none';
            }
        });
    });
}

// =================================
// Form Initialization
// =================================
function initializeForm() {
    const form = document.getElementById('pricing-form');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        calculateAndUpdate();
    });
}

// =================================
// Main Calculation Function
// =================================
async function calculateAndUpdate() {
    showLoading(true);

    try {
        // Calculate option price and Greeks
        const priceData = await calculatePrice();

        // Calculate Greeks sensitivity for charts
        const sensitivityData = await calculateSensitivity();

        // Update UI
        updatePriceDisplay(priceData);
        updateGreeksDisplay(priceData.greeks);
        updateCharts(sensitivityData);

        // Show calculation info
        document.getElementById('calc-info').style.display = 'block';
        document.getElementById('calc-time').textContent =
            (priceData.calculation_time * 1000).toFixed(2) + ' ms';

    } catch (error) {
        console.error('Calculation error:', error);
        alert('Erreur lors du calcul: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// =================================
// API Calls
// =================================
async function calculatePrice() {
    const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(state)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur de calcul');
    }

    return await response.json();
}

async function calculateSensitivity() {
    // Calculate range for spot prices
    const spotMin = Math.max(state.S0 * 0.5, 10);
    const spotMax = state.S0 * 1.5;

    const response = await fetch('/api/greeks_sensitivity', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            K: state.K,
            T: state.T,
            r: state.r,
            sigma: state.sigma,
            option_type: state.option_type,
            spot_range: [spotMin, spotMax],
            points: 50
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur de calcul de sensibilité');
    }

    return await response.json();
}

// =================================
// UI Update Functions
// =================================
function updatePriceDisplay(data) {
    const priceElement = document.getElementById('option-price');
    const detailsElement = document.getElementById('option-details');

    priceElement.textContent = data.price.toFixed(4);

    const optionTypeText = state.option_type === 'call' ? 'Call' : 'Put';
    const methodText = state.method === 'bs' ? 'Black-Scholes' : 'Monte Carlo';
    detailsElement.textContent = `${optionTypeText} Européenne - ${methodText}`;
}

function updateGreeksDisplay(greeks) {
    document.getElementById('delta-value').textContent = greeks.delta.toFixed(4);
    document.getElementById('gamma-value').textContent = greeks.gamma.toFixed(4);
    document.getElementById('vega-value').textContent = greeks.vega.toFixed(4);
    document.getElementById('theta-value').textContent = greeks.theta.toFixed(4);
    document.getElementById('rho-value').textContent = greeks.rho.toFixed(4);
}

function updateCharts(data) {
    const spotPrices = data.spot_prices;
    const greeks = data.greeks;

    // Common layout configuration with rose theme
    const commonLayout = {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(42, 42, 42, 0.5)',
        font: {
            color: '#FCF5EE',
            family: 'Inter, sans-serif',
            size: 10
        },
        margin: { t: 30, r: 15, b: 30, l: 40 },
        xaxis: {
            title: { text: 'Prix S', font: { size: 10 } },
            gridcolor: 'rgba(133, 14, 53, 0.15)',
            zeroline: false
        },
        yaxis: {
            gridcolor: 'rgba(133, 14, 53, 0.15)',
            zeroline: true,
            zerolinecolor: 'rgba(255, 255, 255, 0.2)',
            title: { font: { size: 10 } }
        },
        hovermode: 'closest',
        showlegend: false
    };

    const config = {
        responsive: true,
        displayModeBar: false
    };

    // Delta Chart - Primary rose gradient
    const deltaTrace = {
        x: spotPrices,
        y: greeks.delta,
        type: 'scatter',
        mode: 'lines',
        name: 'Delta',
        line: {
            color: '#EE6983',
            width: 2.5
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(238, 105, 131, 0.15)'
    };

    Plotly.newPlot('delta-chart', [deltaTrace], {
        ...commonLayout,
        title: { text: 'Delta (Δ)', font: { size: 12, color: '#EE6983' } },
        yaxis: { ...commonLayout.yaxis, title: { text: 'Δ', font: { size: 10 } } }
    }, config);

    // Gamma Chart - Light rose
    const gammaTrace = {
        x: spotPrices,
        y: greeks.gamma,
        type: 'scatter',
        mode: 'lines',
        name: 'Gamma',
        line: {
            color: '#FFC4C4',
            width: 2.5
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(255, 196, 196, 0.15)'
    };

    Plotly.newPlot('gamma-chart', [gammaTrace], {
        ...commonLayout,
        title: { text: 'Gamma (Γ)', font: { size: 12, color: '#FFC4C4' } },
        yaxis: { ...commonLayout.yaxis, title: { text: 'Γ', font: { size: 10 } } }
    }, config);

    // Vega Chart - Dark rose
    const vegaTrace = {
        x: spotPrices,
        y: greeks.vega,
        type: 'scatter',
        mode: 'lines',
        name: 'Vega',
        line: {
            color: '#850E35',
            width: 2.5
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(133, 14, 53, 0.15)'
    };

    Plotly.newPlot('vega-chart', [vegaTrace], {
        ...commonLayout,
        title: { text: 'Vega (ν)', font: { size: 12, color: '#850E35' } },
        yaxis: { ...commonLayout.yaxis, title: { text: 'ν', font: { size: 10 } } }
    }, config);

    // Theta Chart - Medium rose
    const thetaTrace = {
        x: spotPrices,
        y: greeks.theta,
        type: 'scatter',
        mode: 'lines',
        name: 'Theta',
        line: {
            color: '#EE6983',
            width: 2.5
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(238, 105, 131, 0.15)'
    };

    Plotly.newPlot('theta-chart', [thetaTrace], {
        ...commonLayout,
        title: { text: 'Theta (Θ)', font: { size: 12, color: '#EE6983' } },
        yaxis: { ...commonLayout.yaxis, title: { text: 'Θ', font: { size: 10 } } }
    }, config);

    // Rho Chart - Light rose
    const rhoTrace = {
        x: spotPrices,
        y: greeks.rho,
        type: 'scatter',
        mode: 'lines',
        name: 'Rho',
        line: {
            color: '#FFC4C4',
            width: 2.5
        },
        fill: 'tozeroy',
        fillcolor: 'rgba(255, 196, 196, 0.15)'
    };

    Plotly.newPlot('rho-chart', [rhoTrace], {
        ...commonLayout,
        title: { text: 'Rho (ρ)', font: { size: 12, color: '#FFC4C4' } },
        yaxis: { ...commonLayout.yaxis, title: { text: 'ρ', font: { size: 10 } } }
    }, config);
}

// =================================
// Utility Functions
// =================================
function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    overlay.style.display = show ? 'flex' : 'none';
}

// =================================
// Auto-update on slider change
// =================================
// Debounce function to avoid too many calculations
let debounceTimer;
function debounce(func, delay) {
    return function () {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(func, delay);
    };
}

// Add auto-update listeners to sliders
document.addEventListener('DOMContentLoaded', function () {
    const sliders = document.querySelectorAll('.slider');
    const debouncedCalculate = debounce(calculateAndUpdate, 500);

    sliders.forEach(slider => {
        slider.addEventListener('change', debouncedCalculate);
    });
});
