from flask import Flask, render_template, request, jsonify
import numpy as np
from Pricing_Options_Ana_Sto import (
    black_scholes_price,
    price_option_mc,
    simuler_ST_antithetique,
    calculate_delta,
    calculate_gamma,
    calculate_vega,
    calculate_theta,
    calculate_rho
)
from MarketDistribution import MarketDistributions
from mgb_engine import box_muller_simulation, generer_matrice_Z, MGB
import time
import pandas as pd
from scipy import stats

app = Flask(__name__)

# Routes
@app.route('/')
def index():
    """Main pricing interface page"""
    return render_template('index.html')

@app.route('/about')
def about():
    """About page with project information"""
    return render_template('about.html')

@app.route('/distributions')
def distributions():
    """Probability distributions simulator page"""
    return render_template('distributions.html')

@app.route('/mgb')
def mgb():
    """Geometric Brownian Motion simulator page"""
    return render_template('mgb.html')

# API Endpoints
@app.route('/api/calculate', methods=['POST'])
def calculate_option():
    """
    Calculate option price and Greeks
    
    Expected JSON input:
    {
        "S0": float,           # Underlying price
        "K": float,            # Strike price
        "T": float,            # Time to maturity (years)
        "r": float,            # Risk-free rate
        "sigma": float,        # Volatility
        "option_type": str,    # "call" or "put"
        "method": str,         # "bs" or "mc"
        "n_simulations": int   # Number of MC simulations (if method=mc)
    }
    """
    try:
        data = request.get_json()
        
        # Extract and validate parameters
        S0 = float(data.get('S0', 100))
        K = float(data.get('K', 100))
        T = float(data.get('T', 1))
        r = float(data.get('r', 0.05))
        sigma = float(data.get('sigma', 0.2))
        option_type = data.get('option_type', 'call').lower()
        method = data.get('method', 'bs').lower()
        n_simulations = int(data.get('n_simulations', 10000))
        
        # Validate inputs
        if S0 <= 0 or K <= 0 or T <= 0 or sigma <= 0:
            return jsonify({'error': 'S0, K, T, and sigma must be positive'}), 400
        
        if option_type not in ['call', 'put']:
            return jsonify({'error': 'option_type must be "call" or "put"'}), 400
        
        if method not in ['bs', 'mc']:
            return jsonify({'error': 'method must be "bs" or "mc"'}), 400
        
        # Calculate price
        start_time = time.time()
        
        if method == 'bs':
            price = black_scholes_price(S0, K, T, r, sigma, option_type)
        else:  # Monte Carlo
            st = simuler_ST_antithetique(S0, T, r, sigma, n_simulations)
            price = price_option_mc(st, K, r, T, option_type)
        
        calc_time = time.time() - start_time
        
        # Calculate Greeks (always using Black-Scholes formulas)
        delta = calculate_delta(S0, K, T, r, sigma, option_type)
        gamma = calculate_gamma(S0, K, T, r, sigma)
        vega = calculate_vega(S0, K, T, r, sigma)
        theta = calculate_theta(S0, K, T, r, sigma, option_type)
        rho = calculate_rho(S0, K, T, r, sigma, option_type)
        
        # Prepare response
        response = {
            'success': True,
            'price': float(price),
            'greeks': {
                'delta': float(delta),
                'gamma': float(gamma),
                'vega': float(vega),
                'theta': float(theta),
                'rho': float(rho)
            },
            'parameters': {
                'S0': S0,
                'K': K,
                'T': T,
                'r': r,
                'sigma': sigma,
                'option_type': option_type,
                'method': method
            },
            'calculation_time': calc_time
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/greeks_sensitivity', methods=['POST'])
def greeks_sensitivity():
    """
    Generate data for Greeks sensitivity charts
    
    Expected JSON input:
    {
        "S0": float,
        "K": float,
        "T": float,
        "r": float,
        "sigma": float,
        "option_type": str,
        "spot_range": [min, max],  # Range for spot price variation
        "points": int               # Number of points to calculate
    }
    """
    try:
        data = request.get_json()
        
        # Extract parameters
        K = float(data.get('K', 100))
        T = float(data.get('T', 1))
        r = float(data.get('r', 0.05))
        sigma = float(data.get('sigma', 0.2))
        option_type = data.get('option_type', 'call').lower()
        
        spot_range = data.get('spot_range', [50, 150])
        points = int(data.get('points', 50))
        
        # Generate spot price range
        spot_prices = np.linspace(spot_range[0], spot_range[1], points)
        
        # Calculate Greeks for each spot price
        deltas = []
        gammas = []
        vegas = []
        thetas = []
        rhos = []
        prices = []
        
        for S0 in spot_prices:
            if S0 > 0:  # Avoid invalid prices
                prices.append(black_scholes_price(S0, K, T, r, sigma, option_type))
                deltas.append(calculate_delta(S0, K, T, r, sigma, option_type))
                gammas.append(calculate_gamma(S0, K, T, r, sigma))
                vegas.append(calculate_vega(S0, K, T, r, sigma))
                thetas.append(calculate_theta(S0, K, T, r, sigma, option_type))
                rhos.append(calculate_rho(S0, K, T, r, sigma, option_type))
            else:
                prices.append(0)
                deltas.append(0)
                gammas.append(0)
                vegas.append(0)
                thetas.append(0)
                rhos.append(0)
        
        # Prepare response
        response = {
            'success': True,
            'spot_prices': spot_prices.tolist(),
            'prices': prices,
            'greeks': {
                'delta': deltas,
                'gamma': gammas,
                'vega': vegas,
                'theta': thetas,
                'rho': rhos
            }
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/simulate_distribution', methods=['POST'])
def simulate_distribution():
    """
    Simulate a probability distribution
    
    Expected JSON input:
    {
        "distribution": str,    # Distribution name
        "params": dict,         # Distribution parameters
        "n_simulations": int    # Number of samples
    }
    """
    try:
        data = request.get_json()
        
        dist_name = data.get('distribution', '').lower()
        params = data.get('params', {})
        n_sim = int(data.get('n_simulations', 10000))
        
        # Validate n_simulations
        if n_sim < 100 or n_sim > 1000000:
            return jsonify({'error': 'n_simulations must be between 100 and 1,000,000'}), 400
        
        # Generate simulation based on distribution type
        samples = None
        dist_type = None  # 'continuous' or 'discrete'
        
        # CONTINUOUS DISTRIBUTIONS
        if dist_name == 'normal':
            mu = float(params.get('mu', 0))
            sigma = float(params.get('sigma', 1))
            if sigma <= 0:
                return jsonify({'error': 'sigma must be > 0'}), 400
            samples = MarketDistributions.normal(n_sim, mu, sigma)
            dist_type = 'continuous'
            
        elif dist_name == 'lognormal':
            mu = float(params.get('mu', 0))
            sigma = float(params.get('sigma', 1))
            if sigma <= 0:
                return jsonify({'error': 'sigma must be > 0'}), 400
            samples = MarketDistributions.log_normal(n_sim, mu, sigma)
            dist_type = 'continuous'
            
        elif dist_name == 'student':
            df = int(params.get('df', 5))
            if df <= 0:
                return jsonify({'error': 'degrees of freedom must be > 0'}), 400
            samples = MarketDistributions.student(n_sim, df)
            dist_type = 'continuous'
            
        elif dist_name == 'chi2':
            k = int(params.get('k', 5))
            if k <= 0:
                return jsonify({'error': 'k must be > 0'}), 400
            samples = MarketDistributions.chi_deux(n_sim, k)
            dist_type = 'continuous'
            
        elif dist_name == 'beta':
            alpha = float(params.get('alpha', 2))
            beta_param = float(params.get('beta', 5))
            if alpha <= 0 or beta_param <= 0:
                return jsonify({'error': 'alpha and beta must be > 0'}), 400
            samples = MarketDistributions.beta(n_sim, alpha, beta_param)
            dist_type = 'continuous'
            
        elif dist_name == 'uniform':
            a = float(params.get('a', 0))
            b = float(params.get('b', 1))
            if a >= b:
                return jsonify({'error': 'a must be < b'}), 400
            samples = MarketDistributions.uniform(n_sim, a, b)
            dist_type = 'continuous'
            
        elif dist_name == 'exponential':
            lambda_ = float(params.get('lambda', 1))
            if lambda_ <= 0:
                return jsonify({'error': 'lambda must be > 0'}), 400
            samples = MarketDistributions.exponential(n_sim, lambda_)
            dist_type = 'continuous'
            
        elif dist_name == 'gamma':
            k = float(params.get('k', 2))
            theta = float(params.get('theta', 2))
            if k <= 0 or theta <= 0:
                return jsonify({'error': 'k and theta must be > 0'}), 400
            samples = MarketDistributions.gamma(n_sim, theta, k)
            dist_type = 'continuous'
            
        elif dist_name == 'weibull':
            k = float(params.get('k', 1.5))
            scale = float(params.get('scale', 1))
            if k <= 0 or scale <= 0:
                return jsonify({'error': 'k and scale must be > 0'}), 400
            samples = MarketDistributions.weibull(n_sim, k, scale)
            dist_type = 'continuous'
            
        elif dist_name == 'triangular':
            a = float(params.get('a', 0))
            b = float(params.get('b', 1))
            c = float(params.get('c', 0.5))
            if not (a < c < b):
                return jsonify({'error': 'Parameters must satisfy: a < c < b'}), 400
            samples = MarketDistributions.triangulaire(n_sim, a, b, c)
            dist_type = 'continuous'
            
        # DISCRETE DISTRIBUTIONS
        elif dist_name == 'binomial':
            n = int(params.get('n', 10))
            p = float(params.get('p', 0.5))
            if n <= 0:
                return jsonify({'error': 'n must be > 0'}), 400
            if not (0 <= p <= 1):
                return jsonify({'error': 'p must be between 0 and 1'}), 400
            samples = MarketDistributions.binomiale(n_sim, n, p)
            dist_type = 'discrete'
            
        elif dist_name == 'poisson':
            lam = float(params.get('lambda', 5))
            if lam <= 0:
                return jsonify({'error': 'lambda must be > 0'}), 400
            samples = MarketDistributions.poisson(n_sim, lam)
            dist_type = 'discrete'
            
        elif dist_name == 'geometric':
            p = float(params.get('p', 0.5))
            if not (0 < p <= 1):
                return jsonify({'error': 'p must be between 0 and 1'}), 400
            samples = MarketDistributions.geometrique(n_sim, p)
            dist_type = 'discrete'
            
        elif dist_name == 'hypergeometric':
            N = int(params.get('N', 50))
            K = int(params.get('K', 20))
            n = int(params.get('n', 10))
            if N <= 0 or K < 0 or n <= 0:
                return jsonify({'error': 'Invalid parameters'}), 400
            if K > N or n > N:
                return jsonify({'error': 'K and n must be <= N'}), 400
            samples = MarketDistributions.hypergeometrique(n_sim, N, K, n)
            dist_type = 'discrete'
            
        # EXTREME/FAT TAIL DISTRIBUTIONS
        elif dist_name == 'pareto':
            alpha = float(params.get('alpha', 2))
            xm = float(params.get('xm', 1))
            if alpha <= 0 or xm <= 0:
                return jsonify({'error': 'alpha and xm must be > 0'}), 400
            samples = MarketDistributions.pareto(n_sim, alpha, xm)
            dist_type = 'continuous'
            
        elif dist_name == 'gev':
            mu = float(params.get('mu', 0))
            sigma = float(params.get('sigma', 1))
            xi = float(params.get('xi', 0.1))
            if sigma <= 0:
                return jsonify({'error': 'sigma must be > 0'}), 400
            samples = MarketDistributions.gev(n_sim, mu, sigma, xi)
            dist_type = 'continuous'
            
        elif dist_name == 'cauchy':
            loc = float(params.get('loc', 0))
            scale = float(params.get('scale', 1))
            if scale <= 0:
                return jsonify({'error': 'scale must be > 0'}), 400
            samples = MarketDistributions.cauchy(n_sim, loc, scale)
            dist_type = 'continuous'
            
        elif dist_name == 'levy':
            loc = float(params.get('loc', 0))
            scale = float(params.get('scale', 1))
            if scale <= 0:
                return jsonify({'error': 'scale must be > 0'}), 400
            samples = MarketDistributions.levy(n_sim, loc, scale)
            dist_type = 'continuous'
            
        else:
            return jsonify({'error': f'Unknown distribution: {dist_name}'}), 400
        
        # Calculate statistics
        samples_clean = samples[np.isfinite(samples)]  # Remove inf/nan
        
        if len(samples_clean) == 0:
            return jsonify({'error': 'All samples are invalid (inf/nan)'}), 400
        
        statistics = {
            'mean': float(np.mean(samples_clean)),
            'median': float(np.median(samples_clean)),
            'std': float(np.std(samples_clean)),
            'variance': float(np.var(samples_clean)),
            'min': float(np.min(samples_clean)),
            'max': float(np.max(samples_clean)),
            'q25': float(np.percentile(samples_clean, 25)),
            'q75': float(np.percentile(samples_clean, 75)),
        }
        
        # Calculate skewness and kurtosis
        try:
            statistics['skewness'] = float(stats.skew(samples_clean))
            statistics['kurtosis'] = float(stats.kurtosis(samples_clean))
        except:
            statistics['skewness'] = None
            statistics['kurtosis'] = None
        
        # Prepare response
        response = {
            'success': True,
            'samples': samples_clean.tolist(),
            'statistics': statistics,
            'dist_type': dist_type,
            'n_samples': len(samples_clean)
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/mgb_single', methods=['POST'])
def mgb_single_trajectory():
    """
    Simulate a single Geometric Brownian Motion trajectory
    
    Expected JSON input:
    {
        "S0": float,      # Initial price
        "mu": float,      # Drift (annual return)
        "sigma": float,   # Volatility (annual)
        "T": float,       # Time horizon (years)
        "N": int          # Number of time steps
    }
    """
    try:
        data = request.get_json()
        
        S0 = float(data.get('S0', 100))
        mu = float(data.get('mu', 0.05))
        sigma = float(data.get('sigma', 0.2))
        T = float(data.get('T', 1.0))
        N = int(data.get('N', 252))
        
        # Validate inputs
        if S0 <= 0:
            return jsonify({'error': 'S0 must be positive'}), 400
        if sigma <= 0:
            return jsonify({'error': 'sigma must be positive'}), 400
        if T <= 0:
            return jsonify({'error': 'T must be positive'}), 400
        if N <= 0:
            return jsonify({'error': 'N must be positive'}), 400
        
        # Generate random numbers
        Z = box_muller_simulation(N)
        
        # Simulate trajectory
        ST = MGB(S0, mu, sigma, T, N, Z)
        
        # Time grid
        t_grid = np.linspace(0, T, N+1)
        
        # Prepare response
        response = {
            'success': True,
            't_grid': t_grid.tolist(),
            'ST': ST.tolist(),
            'params': {
                'S0': S0,
                'mu': mu,
                'sigma': sigma,
                'T': T,
                'N': N
            }
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/mgb_monte_carlo', methods=['POST'])
def mgb_monte_carlo():
    """
    Simulate multiple Geometric Brownian Motion trajectories (Monte Carlo)
    
    Expected JSON input:
    {
        "S0": float,      # Initial price
        "mu": float,      # Drift (annual return)
        "sigma": float,   # Volatility (annual)
        "T": float,       # Time horizon (years)
        "N": int,         # Number of time steps
        "M": int          # Number of simulations
    }
    """
    try:
        data = request.get_json()
        
        S0 = float(data.get('S0', 100))
        mu = float(data.get('mu', 0.05))
        sigma = float(data.get('sigma', 0.2))
        T = float(data.get('T', 1.0))
        N = int(data.get('N', 252))
        M = int(data.get('M', 100))
        
        # Validate inputs
        if S0 <= 0:
            return jsonify({'error': 'S0 must be positive'}), 400
        if sigma <= 0:
            return jsonify({'error': 'sigma must be positive'}), 400
        if T <= 0:
            return jsonify({'error': 'T must be positive'}), 400
        if N <= 0:
            return jsonify({'error': 'N must be positive'}), 400
        if M <= 0 or M > 1000:
            return jsonify({'error': 'M must be between 1 and 1000'}), 400
        
        # Generate random matrix
        Z_matrix = generer_matrice_Z(N, M)
        
        # Simulate all trajectories
        trajectories = []
        for i in range(M):
            ST = MGB(S0, mu, sigma, T, N, Z_matrix[:, i])
            trajectories.append(ST.tolist())
        
        # Time grid
        t_grid = np.linspace(0, T, N+1)
        
        # Calculate theoretical mean
        theoretical_mean = S0 * np.exp(mu * t_grid)
        
        # Get final values for histogram
        final_values = [traj[-1] for traj in trajectories]
        
        # Prepare response
        response = {
            'success': True,
            't_grid': t_grid.tolist(),
            'trajectories': trajectories,
            'theoretical_mean': theoretical_mean.tolist(),
            'final_values': final_values,
            'params': {
                'S0': S0,
                'mu': mu,
                'sigma': sigma,
                'T': T,
                'N': N,
                'M': M
            }
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
