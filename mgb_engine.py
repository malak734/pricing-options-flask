import numpy as np

#Box-Muller Simulation pour Z qui suit une loi Normal Centré Réduite

def box_muller_simulation(n):
    u1 = np.random.rand(n)
    u2 = np.random.rand(n)
    z0 = np.sqrt(-2 * np.log(u1)) * np.cos(2 * np.pi * u2)
    z1 = np.sqrt(-2 * np.log(u1)) * np.sin(2 * np.pi * u2)
    return z0

def generer_matrice_Z(N, M):
    # Calcul du nombre total de points nécessaires
    n_total = N*M 
    # Génération du vecteur plat
    Z_plat = box_muller_simulation(n_total)
    # Transformation en matrice de taille (N, M)
    Z_matrice = Z_plat.reshape(N, M)
    return Z_matrice

def MGB(S0, mu, sigma, T, N, Z):
    ST=S0*np.exp(np.cumsum((mu-0.5*sigma**2)*(T/N)+sigma*Z*np.sqrt(T/N), axis=0))  # Vecteur de taille N
    ST=np.insert(ST, 0, S0, axis=0)   # Vecteur de Taille N+1, point de départ est S0
    return ST


# Le Graphique Spaghetti, Simulation de Monte Carlo de Différentes Scenario Possible 