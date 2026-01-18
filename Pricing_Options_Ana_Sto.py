import numpy as np 
import scipy.stats as stats

# --- GÉNÉRATEUR ALÉATOIRE ---
def get_standard_normal_Z(n):
    u1 = np.random.rand(n)
    u2 = np.random.rand(n)
    z0 = np.sqrt(-2 * np.log(u1)) * np.cos(2 * np.pi * u2)
    return z0

# --- MONTE CARLO ---
def simuler_ST_antithetique(S0, T, r, sigma, n_simulations):
    z = get_standard_normal_Z(n_simulations)
    st1 = S0 * np.exp((r - 0.5 * sigma**2) * T + z * sigma * np.sqrt(T))
    st2 = S0 * np.exp((r - 0.5 * sigma**2) * T - z * sigma * np.sqrt(T))
    return np.concatenate((st1, st2))


def price_option_mc(st, K, r, T, option_type='call'):
    if option_type.lower() == 'call':
        payoff = np.maximum(st - K, 0)
    else: # Put
        payoff = np.maximum(K - st, 0)
    
    prix = np.exp(-r * T) * np.mean(payoff)
    return prix 

# --- BLACK SCHOLES & GRECS ---

def black_scholes_price(S0, K, T, r, sigma, option_type='call'):
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    
    if option_type.lower() == 'call':
        price = S0 * stats.norm.cdf(d1) - K * np.exp(-r * T) * stats.norm.cdf(d2)
    else: # Put
        
        price = K * np.exp(-r * T) * stats.norm.cdf(-d2) - S0 * stats.norm.cdf(-d1)
    return price

def calculate_delta(S0, K, T, r, sigma, option_type='call'):
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    
    if option_type.lower() == 'call':
        return stats.norm.cdf(d1)
    else: # Put
        return stats.norm.cdf(d1) - 1  # Delta Put est négatif

def calculate_gamma(S0, K, T, r, sigma):
    # le même pour Call et Put !
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    gamma = stats.norm.pdf(d1) / (S0 * sigma * np.sqrt(T))
    return gamma

def calculate_vega(S0, K, T, r, sigma):
    # le même pour Call et Put !
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    vega = S0 * np.sqrt(T) * stats.norm.pdf(d1)
    return vega

def calculate_theta(S0, K, T, r, sigma, option_type='call'):
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    
    
    term1 = -(S0 * sigma * stats.norm.pdf(d1)) / (2 * np.sqrt(T))
    
    if option_type.lower() == 'call':
        theta = term1 - r * K * np.exp(-r * T) * stats.norm.cdf(d2)
    else: # Put
        theta = term1 + r * K * np.exp(-r * T) * stats.norm.cdf(-d2)
    return theta

def calculate_rho(S0, K, T, r, sigma, option_type='call'):
    d1 = (np.log(S0 / K) + (r + 0.5 * sigma**2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    
    if option_type.lower() == 'call':
        return K * T * np.exp(-r * T) * stats.norm.cdf(d2)
    else: # Put
        return -K * T * np.exp(-r * T) * stats.norm.cdf(-d2)


if __name__ == "__main__":
    # Paramètres de test
    S0, K, T, r, sigma = 100, 100, 1, 0.05, 0.2
    
    print("--- TEST CALL ---")
    print(f"Prix BS Call: {black_scholes_price(S0, K, T, r, sigma, 'call'):.4f}")
    print(f"Delta Call: {calculate_delta(S0, K, T, r, sigma, 'call'):.4f}")
    
    print("\n--- TEST PUT ---")
    # Pour un Put à la monnaie, le prix doit être un peu plus bas que le Call (à cause des taux d'intérêt)
    # Le Delta doit être négatif (autour de -0.36 ici)
    print(f"Prix BS Put: {black_scholes_price(S0, K, T, r, sigma, 'put'):.4f}")
    print(f"Delta Put: {calculate_delta(S0, K, T, r, sigma, 'put'):.4f}")
    
    # Vérification Monte Carlo Put
    st = simuler_ST_antithetique(S0, T, r, sigma, 10000)
    mc_put = price_option_mc(st, K, r, T, 'put')
    print(f"Prix MC Put: {mc_put:.4f}")
    