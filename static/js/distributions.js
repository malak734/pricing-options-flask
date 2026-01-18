// QLily - Distributions Simulator JavaScript
// Handles distribution selection, parameter forms, and Plotly visualizations

// Distribution metadata and configurations
const DISTRIBUTIONS_CONFIG = {
    // CONTINUOUS DISTRIBUTIONS
    normal: {
        name: 'Loi Normale (Gaussienne)',
        description: 'La loi normale est la distribution la plus importante en statistique, utilisée pour modéliser les rendements financiers et les erreurs de mesure.',
        params: [
            { name: 'mu', label: 'Moyenne (μ)', type: 'number', default: 0, step: 0.1 },
            { name: 'sigma', label: 'Écart-type (σ)', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'continuous'
    },
    lognormal: {
        name: 'Loi Log-Normale',
        description: 'Utilisée pour modéliser les prix d\'actifs et les revenus. Si X suit une loi log-normale, alors ln(X) suit une loi normale.',
        params: [
            { name: 'mu', label: 'Moyenne (μ)', type: 'number', default: 0, step: 0.1 },
            { name: 'sigma', label: 'Écart-type (σ)', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'continuous'
    },
    student: {
        name: 'Loi de Student (t)',
        description: 'Utilisée pour tester des hypothèses sur de petits échantillons et modéliser des queues plus épaisses que la normale.',
        params: [
            { name: 'df', label: 'Degrés de liberté (df)', type: 'number', default: 5, min: 1, step: 1 }
        ],
        category: 'continuous'
    },
    chi2: {
        name: 'Loi du Chi-2',
        description: 'Utilisée en tests d\'hypothèses et pour modéliser la variance d\'échantillons normaux.',
        params: [
            { name: 'k', label: 'Degrés de liberté (k)', type: 'number', default: 5, min: 1, step: 1 }
        ],
        category: 'continuous'
    },
    beta: {
        name: 'Loi Beta',
        description: 'Distribution flexible bornée entre 0 et 1, utilisée en finance pour modéliser des probabilités et des proportions.',
        params: [
            { name: 'alpha', label: 'Alpha (α)', type: 'number', default: 2, min: 0.1, step: 0.1 },
            { name: 'beta', label: 'Beta (β)', type: 'number', default: 5, min: 0.1, step: 0.1 }
        ],
        category: 'continuous'
    },
    uniform: {
        name: 'Loi Uniforme',
        description: 'Tous les résultats dans un intervalle ont la même probabilité. Utilisée pour des scénarios neutres.',
        params: [
            { name: 'a', label: 'Minimum (a)', type: 'number', default: 0, step: 0.1 },
            { name: 'b', label: 'Maximum (b)', type: 'number', default: 1, step: 0.1 }
        ],
        category: 'continuous'
    },
    exponential: {
        name: 'Loi Exponentielle',
        description: 'Modélise le temps entre événements dans un processus de Poisson. Utilisée pour les temps d\'attente.',
        params: [
            { name: 'lambda', label: 'Taux (λ)', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'continuous'
    },
    gamma: {
        name: 'Loi Gamma',
        description: 'Généralisation de la loi exponentielle, utilisée pour modéliser des temps d\'attente agrégés.',
        params: [
            { name: 'k', label: 'Forme (k)', type: 'number', default: 2, min: 0.1, step: 0.1 },
            { name: 'theta', label: 'Échelle (θ)', type: 'number', default: 2, min: 0.01, step: 0.1 }
        ],
        category: 'continuous'
    },
    weibull: {
        name: 'Loi de Weibull',
        description: 'Utilisée en analyse de fiabilité et pour modéliser les distributions de durée de vie.',
        params: [
            { name: 'k', label: 'Forme (k)', type: 'number', default: 1.5, min: 0.1, step: 0.1 },
            { name: 'scale', label: 'Échelle (λ)', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'continuous'
    },
    triangular: {
        name: 'Loi Triangulaire',
        description: 'Distribution simple avec support borné, utilisée quand on connaît le minimum, maximum et mode.',
        params: [
            { name: 'a', label: 'Minimum (a)', type: 'number', default: 0, step: 0.1 },
            { name: 'b', label: 'Maximum (b)', type: 'number', default: 1, step: 0.1 },
            { name: 'c', label: 'Mode (c)', type: 'number', default: 0.5, step: 0.1 }
        ],
        category: 'continuous'
    },

    // DISCRETE DISTRIBUTIONS
    binomial: {
        name: 'Loi Binomiale',
        description: 'Nombre de succès dans n essais indépendants. Utilisée pour modéliser des événements binaires répétés.',
        params: [
            { name: 'n', label: 'Nombre d\'essais (n)', type: 'number', default: 10, min: 1, step: 1 },
            { name: 'p', label: 'Probabilité (p)', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01 }
        ],
        category: 'discrete'
    },
    poisson: {
        name: 'Loi de Poisson',
        description: 'Nombre d\'événements rares dans un intervalle de temps fixe. Utilisée pour les sauts de marché.',
        params: [
            { name: 'lambda', label: 'Taux moyen (λ)', type: 'number', default: 5, min: 0.1, step: 0.1 }
        ],
        category: 'discrete'
    },
    geometric: {
        name: 'Loi Géométrique',
        description: 'Nombre d\'essais jusqu\'au premier succès. Utilisée pour modéliser le temps d\'attente discret.',
        params: [
            { name: 'p', label: 'Probabilité (p)', type: 'number', default: 0.5, min: 0.01, max: 1, step: 0.01 }
        ],
        category: 'discrete'
    },
    hypergeometric: {
        name: 'Loi Hypergéométrique',
        description: 'Échantillonnage sans remise d\'une population finie. Utilisée en contrôle qualité.',
        params: [
            { name: 'N', label: 'Population (N)', type: 'number', default: 50, min: 1, step: 1 },
            { name: 'K', label: 'Succès dans population (K)', type: 'number', default: 20, min: 0, step: 1 },
            { name: 'n', label: 'Taille échantillon (n)', type: 'number', default: 10, min: 1, step: 1 }
        ],
        category: 'discrete'
    },

    // EXTREME/FAT TAIL DISTRIBUTIONS
    pareto: {
        name: 'Loi de Pareto',
        description: 'Distribution des événements rares avec queues épaisses. Utilisée pour modéliser la richesse et les grands risques.',
        params: [
            { name: 'alpha', label: 'Forme (α)', type: 'number', default: 2, min: 0.1, step: 0.1 },
            { name: 'xm', label: 'Minimum (xm)', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'extreme'
    },
    gev: {
        name: 'GEV (Generalized Extreme Value)',
        description: 'Distribution des valeurs extrêmes généralisée. Utilisée en Value-at-Risk et gestion des risques extrêmes.',
        params: [
            { name: 'mu', label: 'Localisation (μ)', type: 'number', default: 0, step: 0.1 },
            { name: 'sigma', label: 'Échelle (σ)', type: 'number', default: 1, min: 0.01, step: 0.1 },
            { name: 'xi', label: 'Forme (ξ)', type: 'number', default: 0.1, step: 0.01 }
        ],
        category: 'extreme'
    },
    cauchy: {
        name: 'Loi de Cauchy',
        description: 'Distribution sans moyenne ni variance définie. Utilisée pour modéliser des événements extrêmes.',
        params: [
            { name: 'loc', label: 'Localisation', type: 'number', default: 0, step: 0.1 },
            { name: 'scale', label: 'Échelle', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'extreme'
    },
    levy: {
        name: 'Loi de Lévy',
        description: 'Distribution à queue épaisse asymétrique. Utilisée pour modéliser des sauts de prix extrêmes.',
        params: [
            { name: 'loc', label: 'Localisation', type: 'number', default: 0, step: 0.1 },
            { name: 'scale', label: 'Échelle', type: 'number', default: 1, min: 0.01, step: 0.1 }
        ],
        category: 'extreme'
    }
};

// Global state
let currentDistribution = null;
let currentSimulationData = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    initializeCategoryTabs();
    initializeDistributionList();
    initializeSimulationSlider();
    initializeSimulateButton();
});

// Category tabs switching
function initializeCategoryTabs() {
    const tabs = document.querySelectorAll('.dist-tab');
    const lists = document.querySelectorAll('.dist-list');

    tabs.forEach(tab => {
        tab.addEventListener('click', function () {
            const category = this.dataset.category;

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            // Show corresponding list
            lists.forEach(list => list.classList.remove('active'));
            document.getElementById(`${category}-list`).classList.add('active');
        });
    });
}

// Distribution selection
function initializeDistributionList() {
    const distButtons = document.querySelectorAll('.dist-list-item');

    distButtons.forEach(button => {
        button.addEventListener('click', function () {
            const distName = this.dataset.dist;
            selectDistribution(distName);

            // Update active state
            distButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Select a distribution and show its parameter form
function selectDistribution(distName) {
    currentDistribution = distName;
    const config = DISTRIBUTIONS_CONFIG[distName];

    if (!config) {
        console.error('Unknown distribution:', distName);
        return;
    }

    // Generate parameter form
    const formContainer = document.getElementById('dist-params-form');
    let formHTML = `
        <h3 class="form-title">${config.name}</h3>
        <p class="form-description">${config.description}</p>
    `;

    // Add parameter inputs
    config.params.forEach(param => {
        formHTML += `
            <div class="form-group">
                <label class="form-label">
                    ${param.label}
                    <span class="param-value" id="${param.name}-value">${param.default}</span>
                </label>
                <input 
                    type="number" 
                    id="param-${param.name}" 
                    class="form-input param-input" 
                    value="${param.default}"
                    ${param.min !== undefined ? `min="${param.min}"` : ''}
                    ${param.max !== undefined ? `max="${param.max}"` : ''}
                    step="${param.step || 0.1}"
                    data-param="${param.name}"
                >
            </div>
        `;
    });

    formContainer.innerHTML = formHTML;

    // Add event listeners to update value displays
    const paramInputs = formContainer.querySelectorAll('.param-input');
    paramInputs.forEach(input => {
        input.addEventListener('input', function () {
            const paramName = this.dataset.param;
            const valueDisplay = document.getElementById(`${paramName}-value`);
            if (valueDisplay) {
                valueDisplay.textContent = this.value;
            }
        });
    });
}

// Number of simulations slider
function initializeSimulationSlider() {
    const slider = document.getElementById('n-simulations');
    const valueDisplay = document.getElementById('n-simulations-value');

    slider.addEventListener('input', function () {
        valueDisplay.textContent = parseInt(this.value).toLocaleString();
    });
}

// Simulate button
function initializeSimulateButton() {
    const button = document.getElementById('btn-simulate');

    button.addEventListener('click', function () {
        if (!currentDistribution) {
            alert('Veuillez sélectionner une distribution');
            return;
        }

        runSimulation();
    });
}

// Run the simulation
async function runSimulation() {
    // Collect parameters
    const params = {};
    const config = DISTRIBUTIONS_CONFIG[currentDistribution];

    config.params.forEach(param => {
        const input = document.getElementById(`param-${param.name}`);
        if (input) {
            params[param.name] = parseFloat(input.value);
        }
    });

    const nSimulations = parseInt(document.getElementById('n-simulations').value);

    // Show loading overlay
    document.getElementById('loading-overlay').style.display = 'flex';

    try {
        // Call API
        const response = await fetch('/api/simulate_distribution', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                distribution: currentDistribution,
                params: params,
                n_simulations: nSimulations
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Simulation failed');
        }

        // Store simulation data
        currentSimulationData = data;

        // Update UI
        showResults(data);

    } catch (error) {
        console.error('Simulation error:', error);
        alert(`Erreur de simulation: ${error.message}`);
    } finally {
        // Hide loading overlay
        document.getElementById('loading-overlay').style.display = 'none';
    }
}

// Show simulation results
function showResults(data) {
    // Hide welcome message
    document.getElementById('dist-welcome').style.display = 'none';

    // Show results container
    const resultsContainer = document.getElementById('dist-results');
    resultsContainer.style.display = 'block';

    // Update distribution info
    const config = DISTRIBUTIONS_CONFIG[currentDistribution];
    document.getElementById('dist-title').innerHTML = `<i class="fas fa-chart-bar"></i> ${config.name}`;
    document.getElementById('dist-description').textContent = config.description;

    // Update statistics
    updateStatistics(data.statistics);

    // Generate charts
    generateCharts(data);
}

// Update statistics cards
function updateStatistics(stats) {
    document.getElementById('stat-mean').textContent = stats.mean.toFixed(4);
    document.getElementById('stat-std').textContent = stats.std.toFixed(4);
    document.getElementById('stat-variance').textContent = stats.variance.toFixed(4);
    document.getElementById('stat-median').textContent = stats.median.toFixed(4);
    document.getElementById('stat-skewness').textContent = stats.skewness !== null ? stats.skewness.toFixed(4) : 'N/A';
    document.getElementById('stat-kurtosis').textContent = stats.kurtosis !== null ? stats.kurtosis.toFixed(4) : 'N/A';
}

// Generate Plotly charts
function generateCharts(data) {
    const samples = data.samples;
    const distType = data.dist_type;

    // Common layout settings
    const layoutBase = {
        paper_bgcolor: '#1a1a1a',
        plot_bgcolor: '#2a2a2a',
        font: { color: '#FCF5EE', family: 'Inter' },
        margin: { t: 40, r: 20, b: 40, l: 50 },
        showlegend: false
    };

    const config = { responsive: true, displayModeBar: false };

    // 1. Histogram
    const histogramTrace = {
        x: samples,
        type: 'histogram',
        nbinsx: 50,
        marker: {
            color: '#EE6983',
            line: { color: '#850E35', width: 1 }
        },
        name: 'Simulations'
    };

    const histogramLayout = {
        ...layoutBase,
        title: 'Histogramme des Simulations Monte Carlo',
        xaxis: { title: 'Valeur', gridcolor: '#3a3a3a' },
        yaxis: { title: 'Fréquence', gridcolor: '#3a3a3a' }
    };

    Plotly.newPlot('histogram-chart', [histogramTrace], histogramLayout, config);

    // 2. CDF (Empirical)
    const sortedSamples = [...samples].sort((a, b) => a - b);
    const cdfX = [...new Set(sortedSamples)].sort((a, b) => a - b);
    const cdfY = cdfX.map(val => samples.filter(s => s <= val).length / samples.length);

    const cdfTrace = {
        x: cdfX,
        y: cdfY,
        type: 'scatter',
        mode: 'lines',
        line: { color: '#850E35', width: 3 },
        name: 'CDF'
    };

    const cdfLayout = {
        ...layoutBase,
        title: 'Fonction de Répartition Cumulative (CDF)',
        xaxis: { title: 'Valeur', gridcolor: '#3a3a3a' },
        yaxis: { title: 'Probabilité cumulative', gridcolor: '#3a3a3a', range: [0, 1] }
    };

    Plotly.newPlot('cdf-chart', [cdfTrace], cdfLayout, config);
}
