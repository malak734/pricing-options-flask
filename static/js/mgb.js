// QLily - Geometric Brownian Motion Simulator JavaScript
// Handles MGB simulations and Plotly visualizations

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    initializeParameterInputs();
    initializeSingleTrajectoryForm();
    initializeMonteCarloForm();
});

// Initialize parameter input listeners
function initializeParameterInputs() {
    // Single trajectory inputs
    const singleInputs = ['single-S0', 'single-mu', 'single-sigma', 'single-T', 'single-N'];
    singleInputs.forEach(id => {
        const input = document.getElementById(id);
        const valueDisplay = document.getElementById(id + '-value');
        if (input && valueDisplay) {
            input.addEventListener('input', function () {
                valueDisplay.textContent = this.value;
            });
        }
    });

    // Monte Carlo inputs
    const mcInputs = ['mc-S0', 'mc-mu', 'mc-sigma', 'mc-T', 'mc-N', 'mc-M'];
    mcInputs.forEach(id => {
        const input = document.getElementById(id);
        const valueDisplay = document.getElementById(id + '-value');
        if (input && valueDisplay) {
            input.addEventListener('input', function () {
                valueDisplay.textContent = this.value;
            });
        }
    });
}

// Initialize single trajectory form
function initializeSingleTrajectoryForm() {
    const form = document.getElementById('single-form');
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const params = {
            S0: parseFloat(document.getElementById('single-S0').value),
            mu: parseFloat(document.getElementById('single-mu').value),
            sigma: parseFloat(document.getElementById('single-sigma').value),
            T: parseFloat(document.getElementById('single-T').value),
            N: parseInt(document.getElementById('single-N').value)
        };

        await runSingleTrajectory(params);
    });
}

// Initialize Monte Carlo form
function initializeMonteCarloForm() {
    const form = document.getElementById('monte-carlo-form');
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const params = {
            S0: parseFloat(document.getElementById('mc-S0').value),
            mu: parseFloat(document.getElementById('mc-mu').value),
            sigma: parseFloat(document.getElementById('mc-sigma').value),
            T: parseFloat(document.getElementById('mc-T').value),
            N: parseInt(document.getElementById('mc-N').value),
            M: parseInt(document.getElementById('mc-M').value)
        };

        await runMonteCarlo(params);
    });
}

// Run single trajectory simulation
async function runSingleTrajectory(params) {
    // Show loading overlay
    document.getElementById('loading-overlay').style.display = 'flex';

    try {
        const response = await fetch('/api/mgb_single', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Simulation failed');
        }

        // Plot single trajectory
        plotSingleTrajectory(data);

    } catch (error) {
        console.error('Single trajectory error:', error);
        alert(`Erreur de simulation: ${error.message}`);
    } finally {
        document.getElementById('loading-overlay').style.display = 'none';
    }
}

// Run Monte Carlo simulation
async function runMonteCarlo(params) {
    // Show loading overlay
    document.getElementById('loading-overlay').style.display = 'flex';

    try {
        const response = await fetch('/api/mgb_monte_carlo', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || 'Simulation failed');
        }

        // Plot Monte Carlo results
        plotMonteCarlo(data);

    } catch (error) {
        console.error('Monte Carlo error:', error);
        alert(`Erreur de simulation: ${error.message}`);
    } finally {
        document.getElementById('loading-overlay').style.display = 'none';
    }
}

// Plot single trajectory
function plotSingleTrajectory(data) {
    const trace = {
        x: data.t_grid,
        y: data.ST,
        type: 'scatter',
        mode: 'lines',
        name: 'Trajectoire simulée',
        line: {
            color: '#EE6983',
            width: 2
        }
    };

    const layout = {
        title: 'Simulation du Mouvement Brownien Géométrique',
        xaxis: {
            title: 'Temps (Années)',
            gridcolor: '#3a3a3a'
        },
        yaxis: {
            title: "Prix de l'actif",
            gridcolor: '#3a3a3a'
        },
        paper_bgcolor: '#1a1a1a',
        plot_bgcolor: '#2a2a2a',
        font: { color: '#FCF5EE', family: 'Inter' },
        showlegend: true,
        legend: {
            x: 0,
            y: 1,
            bgcolor: 'rgba(0,0,0,0)'
        }
    };

    const config = { responsive: true, displayModeBar: false };

    Plotly.newPlot('single-chart', [trace], layout, config);
}

// Plot Monte Carlo simulation
function plotMonteCarlo(data) {
    // Create subplots using Plotly.js
    const layout = {
        title: 'Simulation Monte Carlo et Distribution Log-Normale Finale',
        paper_bgcolor: '#1a1a1a',
        plot_bgcolor: '#2a2a2a',
        font: { color: '#FCF5EE', family: 'Inter' },
        showlegend: true,
        legend: {
            x: 0,
            y: 1,
            bgcolor: 'rgba(0,0,0,0)'
        },
        grid: {
            rows: 1,
            columns: 2,
            pattern: 'independent',
            roworder: 'top to bottom',
            subplots: [['xy', 'x2y2']]
        },
        xaxis: {
            title: 'Temps (t)',
            domain: [0, 0.75],
            gridcolor: '#3a3a3a'
        },
        yaxis: {
            title: 'Valeur (S_t)',
            gridcolor: '#3a3a3a'
        },
        xaxis2: {
            title: 'Fréquence',
            domain: [0.8, 1],
            gridcolor: '#3a3a3a'
        },
        yaxis2: {
            anchor: 'x2',
            gridcolor: '#3a3a3a'
        }
    };

    const traces = [];

    // Add all trajectories
    data.trajectories.forEach((traj, i) => {
        traces.push({
            x: data.t_grid,
            y: traj,
            type: 'scatter',
            mode: 'lines',
            line: {
                width: 1,
                color: `rgba(238, 105, 131, ${0.3 + (Math.random() * 0.4)})`
            },
            opacity: 0.5,
            showlegend: false,
            name: `Sim ${i}`,
            xaxis: 'x',
            yaxis: 'y'
        });
    });

    // Add theoretical mean
    traces.push({
        x: data.t_grid,
        y: data.theoretical_mean,
        type: 'scatter',
        mode: 'lines',
        line: {
            color: 'white',
            width: 3,
            dash: 'dash'
        },
        name: 'Moyenne Théorique',
        xaxis: 'x',
        yaxis: 'y'
    });

    // Add histogram
    traces.push({
        y: data.final_values,
        type: 'histogram',
        orientation: 'h',
        marker: {
            color: '#EE6983',
            line: { color: '#850E35', width: 1 }
        },
        name: 'Distribution à T',
        nbinsy: 30,
        histnorm: 'probability density',
        xaxis: 'x2',
        yaxis: 'y2'
    });

    const config = { responsive: true, displayModeBar: false };

    Plotly.newPlot('monte-carlo-chart', traces, layout, config);
}
