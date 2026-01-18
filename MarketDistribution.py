import numpy as np
from scipy.special import factorial
import pandas as pd

class MarketDistributions:
    """
    Bibliothèque de simulation de lois de probabilité pour la finance quantitative.
    Regroupe les lois Continues, à Queues Épaisses (Fat Tails) et Discrètes.
    """

    # =========================================================================
    # 1. HELPER (Brique de base) - Privé
    # =========================================================================
    @staticmethod
    def _normal_standard(n):
        """
        Génère une loi Normale centrée réduite (0, 1) via Box-Muller.
        Utilisée comme brique de base pour les autres lois.
        """
        u1 = np.random.rand(n)
        u2 = np.random.rand(n)
        z = np.sqrt(-2 * np.log(u1)) * np.cos(2 * np.pi * u2)
        return z

    # =========================================================================
    # 2. LOIS CONTINUES (Classiques)
    # =========================================================================
    @staticmethod
    def normal(n, mu=0, sigma=1):
        z = MarketDistributions._normal_standard(n)
        return mu + sigma * z

    @staticmethod
    def uniform(n, a, b):
        u = np.random.rand(n)
        x=a+(b-a)*u
        return x
    @staticmethod
    def exponential(n, lambda_):
        u = np.random.rand(n)
        x=-np.log(1-u)/lambda_
        return x

    @staticmethod
    def log_normal(n, mu=0, sigma=1):
        # On réutilise la méthode statique définie juste au-dessus
        return np.exp(MarketDistributions.normal(n, mu, sigma))

    @staticmethod
    def chi_deux(n, k):
        # Somme de carrés de normales
        n_total = n * k
        z = MarketDistributions._normal_standard(n_total)
        z_mat = z.reshape(n, k)
        return np.sum(z_mat**2, axis=1)

    @staticmethod
    def student(n, k):
        z = MarketDistributions._normal_standard(n)
        v = MarketDistributions.chi_deux(n, k)
        return z / np.sqrt(v / k)

    @staticmethod
    def gamma(n,theta, k):
        lambda_=1/theta
        def exponentielle(n, lambda_):
            u = np.random.rand(n)
            x=-np.log(1-u)/lambda_
            return x
        k=int(k)
        n_total = n*k 
        e = exponentielle(n_total, lambda_)
        E = e.reshape(n, k)
        gamma=np.sum(E, axis=1)
        return gamma
        
    @staticmethod
    def beta(n, alpha, beta_param):
        def gamma(n,theta, k):
            lambda_=1/theta
            def exponentielle(n, lambda_):
                u = np.random.rand(n)
                x=-np.log(1-u)/lambda_
                return x
            k=int(k)
            n_total = n*k 
            e = exponentielle(n_total, lambda_)
            E = e.reshape(n, k)
            gamma=np.sum(E, axis=1)
            return gamma
        gama_1=gamma(n,1, alpha)
        gama_2=gamma(n,1, beta)
        return gama_1/(gama_1+gama_2)
    @staticmethod
    def weibull(n, k, scale):
        u = np.random.rand(n)
        return scale * (-np.log(1 - u))**(1/k)

    @staticmethod
    def triangulaire(n, a, b, c):
        u = np.random.rand(n)
        fc = (c - a) / (b - a)
        return np.where(
            u < fc,
            a + np.sqrt(u * (b - a) * (c - a)),
            b - np.sqrt((1 - u) * (b - a) * (b - c))
        )

    # =========================================================================
    # 3. LOIS FAT TAILS (Risques Extrêmes)
    # =========================================================================
    @staticmethod
    def pareto(n, alpha, xm=1):
        u = np.random.rand(n)
        return xm / (1 - u)**(1/alpha)

    @staticmethod
    def cauchy(n, loc=0, scale=1):
        u = np.random.rand(n)
        return loc + scale * np.tan(np.pi * (u - 0.5))

    @staticmethod
    def levy(n, loc=0, scale=1):
        z = MarketDistributions._normal_standard(n)
        # Sécurité division par zéro
        epsilon = 1e-10
        z = np.where(np.abs(z) < epsilon, epsilon, z)
        return loc + scale / (z**2)

    # =========================================================================
    # 4. LOIS DISCRÈTES (Comptage)
    # =========================================================================
    @staticmethod
    def binomiale(n_simulations, n_trials, p):
            """
            n_simulations : Nombre de scénarios à générer (ex: 10000)
            n_trials      : Nombre d'essais par scénario (ex: 10 lancers de pièce)
            p             : Probabilité de succès (ex: 0.5)
            """
            
            # 1. Génération des aléas uniformes (notre "jauge")
            u = np.random.rand(n_simulations)

            # 2. Construction de l'Escalier (La table de probabilités)
            # On doit calculer P(X=k) pour TOUS les k possibles (de 0 à n_trials)
            all_k = np.arange(0, n_trials + 1)
            
            # Calcul vectorisé de la formule Binomiale (plus rapide que ta boucle)
            # P(X=k) = C(n,k) * p^k * (1-p)^(n-k)
            coef_binom = factorial(n_trials) / (factorial(all_k) * factorial(n_trials - all_k))
            probs = coef_binom * (p**all_k) * ((1-p)**(n_trials - all_k))
            
            # 3. Calcul des Probabilités Cumulées (CDF)
            # C'est ça qui crée l'escalier [0.1, 0.3, 0.8, 1.0 ...]
            cdf = np.cumsum(probs)
            
            # 4. La méthode d'Inversion (Recherche du palier)
            # Pour chaque u, on cherche l'indice où u s'insère dans la CDF
            simulation = np.searchsorted(cdf, u)
            
            return simulation
    @staticmethod
    def poisson(n_simulations, lam):
        """
        n_simulations : Nombre de scénarios
        lam (Lambda)  : Nombre moyen d'événements (ex: 5 sauts par jour)
        """
        
        # 1. Génération des aléas
        u = np.random.rand(n_simulations)

        # 2. Définir la taille de l'escalier (La Borne Max)
        # Règle de pouce de Quant : Lambda + 4 écarts-types couvre 99.99% des cas
        # On ajoute une petite marge de sécurité (+10)
        max_k = int(lam + 4 * np.sqrt(lam) + 10)
        
        # On crée tous les k possibles de 0 à max_k
        k_values = np.arange(0, max_k)
        
        # 3. Calcul des Probabilités (Hauteur des marches)
        # Formule : (lambda^k * exp(-lambda)) / k!
        probs = (lam**k_values * np.exp(-lam)) / factorial(k_values)
        
        # 4. Probabilités Cumulées (L'escalier)
        cdf = np.cumsum(probs)
        
        # Petite sécurité : on s'assure que le dernier point est bien 1.0
        # (pour éviter des erreurs d'arrondi flottant)
        if cdf[-1] < 1.0:
            cdf[-1] = 1.0
        
        # 5. Inversion (Recherche du palier)
        simulation = np.searchsorted(cdf, u)
        
        return simulation

    @staticmethod
    def geometrique(n_sim, p):
        u = np.random.rand(n_sim)
        return np.ceil(np.log(1 - u) / np.log(1 - p))

    @staticmethod
    def hypergeometrique(n_sim, N, K, n):
        """
        Loi Hypergeométrique
        n_sim : Nombre de simulations
        N     : Taille de la population
        K     : Nombre de succès dans la population
        n     : Nombre de tirages (sans remise)
        """
        from scipy.special import comb
        
        # 1. Génération des aléas uniformes
        u = np.random.rand(n_sim)
        
        # 2. Définir la plage de valeurs possibles
        # k peut aller de max(0, n-(N-K)) à min(n, K)
        k_min = max(0, n - (N - K))
        k_max = min(n, K)
        k_values = np.arange(k_min, k_max + 1)
        
        # 3. Calcul des probabilités P(X=k)
        # P(X=k) = C(K,k) * C(N-K, n-k) / C(N, n)
        probs = np.array([
            (comb(K, k, exact=True) * comb(N - K, n - k, exact=True)) / 
            comb(N, n, exact=True)
            for k in k_values
        ], dtype=float)
        
        # 4. Probabilités cumulées (CDF)
        cdf = np.cumsum(probs)
        
        # 5. Inversion
        simulation = k_values[np.searchsorted(cdf, u)]
        
        return simulation

    # =========================================================================
    # 5. LOIS DES ÉVÉNEMENTS EXTRÊMES / GEV
    # =========================================================================
    @staticmethod
    def gev(n, mu=0, sigma=1, xi=0.1):
        """
        GEV - Generalized Extreme Value Distribution
        mu    : Paramètre de localisation (location)
        sigma : Paramètre d'échelle (scale) > 0
        xi    : Paramètre de forme (shape)
                xi > 0 : Fréchet (queues épaisses)
                xi = 0 : Gumbel (queues exponentielles)
                xi < 0 : Weibull inversé (queues bornées)
        """
        u = np.random.rand(n)
        
        epsilon = 1e-10  # Pour éviter les divisions par zéro
        
        if abs(xi) < epsilon:  # Cas Gumbel (xi ≈ 0)
            return mu - sigma * np.log(-np.log(u))
        else:  # Cas Fréchet ou Weibull
            return mu + (sigma / xi) * ((-np.log(u))**(-xi) - 1)