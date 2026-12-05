import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { isMockPreviewEnabled, initMockPreviewAuth } from "./mockPreviewBootstrap";
import { Permission, getPermissionsForRole, isRouteAuthorized } from "@/authorization";
import { apiService } from "@/api/apiService";
import { getFallbackApiBaseUrl } from "@/api/appConfig";
import { clearOfflineCache, setOfflineCacheScope } from "@/api/offlineCache";

export interface User {
  id: string | number;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
  is_superuser: boolean;
  is_staff: boolean;
  role?: string;
  user_type?: string;
  organization?: {
    id: number;
    name: string;
    domain: string;
  };
  branch?: {
    id: number;
    name: string;
  };
  permissions?: Record<string, boolean>;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  baseUrl: string | null;
  permissions: Permission[];
  hasPermission: (permission: Permission) => boolean;
  isRouteAllowed: (route: string) => boolean;
  login: (token: string, userData: User, baseUrl: string) => Promise<void>;
  logout: () => Promise<void>;
  setBaseUrl: (url: string) => Promise<void>;
  refreshAuthSession: (personaId?: string) => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [baseUrl, setBaseUrlState] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const resolveAndSetUserPermissions = (userData: User | null, personaId?: string | null) => {
    if (!userData) {
      setPermissions([]);
      return;
    }
    const roleOrId = personaId || userData.role || 'Student';
    const computedPermissions = getPermissionsForRole(roleOrId);
    setPermissions(computedPermissions);
  };

  const loadStoredAuth = useCallback(async () => {
    try {
      // Auto-initialize development mock preview session if enabled
      if (isMockPreviewEnabled()) {
        await initMockPreviewAuth();
      }

      const storedToken = await AsyncStorage.getItem("auth_token");
      const storedUser = await AsyncStorage.getItem("user_data");
      const storedBaseUrl = await AsyncStorage.getItem("base_url");
      const personaId = await AsyncStorage.getItem("mock_persona_id");

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setOfflineCacheScope(parsedUser.id, parsedUser.organization?.id);
        setToken(storedToken);
        setUser(parsedUser);
        setIsAuthenticated(true);
        resolveAndSetUserPermissions(parsedUser, personaId);

        // Verify token is still valid without invalidating sessions during transient offline outages
        try {
          const response = await fetch(`${storedBaseUrl || getFallbackApiBaseUrl()}/api/academic-years/`, {
            headers: {
              'Authorization': `Token ${storedToken}`,
              'Content-Type': 'application/json',
            },
          });

          if (response.status === 401 && !isMockPreviewEnabled()) {
            await AsyncStorage.multiRemove(["auth_token", "user_data"]);
            await clearOfflineCache();
            setOfflineCacheScope(null, null);
            setIsAuthenticated(false);
            setUser(null);
            setToken(null);
            setPermissions([]);
          }
        } catch {
          // Preserve cached session when network is unreachable
        }
      }

      if (storedBaseUrl) {
        setBaseUrlState(storedBaseUrl);
      }
    } catch (error) {
      console.error("Error loading stored auth:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoredAuth();
  }, [loadStoredAuth]);

  // Register global 401 session-expiry handler
  useEffect(() => {
    apiService.setOnUnauthorized(() => {
      void clearOfflineCache();
      setOfflineCacheScope(null, null);
      setToken(null);
      setUser(null);
      setPermissions([]);
      setIsAuthenticated(false);
      router.replace("/auth/login");
    });
    return () => {
      apiService.setOnUnauthorized(null);
    };
  }, []);

  const refreshAuthSession = useCallback(async (personaId?: string) => {
    setIsLoading(true);
    try {
      const storedToken = await AsyncStorage.getItem("auth_token");
      const storedUser = await AsyncStorage.getItem("user_data");
      const storedBaseUrl = await AsyncStorage.getItem("base_url");
      const currentPersona = personaId || (await AsyncStorage.getItem("mock_persona_id"));

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setOfflineCacheScope(parsedUser.id, parsedUser.organization?.id);
        setToken(storedToken);
        setUser(parsedUser);
        setIsAuthenticated(true);
        resolveAndSetUserPermissions(parsedUser, currentPersona);
      } else {
        setUser(null);
        await clearOfflineCache();
      setOfflineCacheScope(null, null);
      setToken(null);
        setIsAuthenticated(false);
        setPermissions([]);
      }

      if (storedBaseUrl) {
        setBaseUrlState(storedBaseUrl);
      }
    } catch (err) {
      console.error("Error refreshing auth session:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (
    authToken: string,
    userData: User,
    orgBaseUrl: string,
  ) => {
    try {
      await AsyncStorage.multiSet([
        ["auth_token", authToken],
        ["user_data", JSON.stringify(userData)],
        ["base_url", orgBaseUrl],
        ["hasSeenOnboarding", "true"],
      ]);

      setOfflineCacheScope(userData.id, userData.organization?.id);
      setToken(authToken);
      setUser(userData);
      setBaseUrlState(orgBaseUrl);
      setIsAuthenticated(true);
      resolveAndSetUserPermissions(userData);
    } catch (error) {
      console.error("Error storing auth data:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove([
        "auth_token",
        "user_data",
        "base_url",
        "mock_persona_id",
        "global_selected_branch",
        "global_selected_academic_year",
      ]);
      await clearOfflineCache();
      setOfflineCacheScope(null, null);
      setToken(null);
      setUser(null);
      setPermissions([]);
      setBaseUrlState(null);
      setIsAuthenticated(false);
      router.replace("/auth/login");
    } catch (error) {
      console.error("Error clearing auth data:", error);
    }
  };

  const setBaseUrl = async (url: string) => {
    if (!url || url.trim() === "") {
      console.error("Error: The provided base URL is undefined or empty.");
      return;
    }

    try {
      const cleanUrl = url.trim();
      await AsyncStorage.setItem("base_url", cleanUrl);
      setBaseUrlState(cleanUrl);
    } catch (error) {
      console.error("Error storing base URL:", error);
      throw error;
    }
  };

  const hasPermission = useCallback((permission: Permission): boolean => {
    if (user?.is_superuser) return true;
    return permissions.includes(permission);
  }, [user, permissions]);

  const isRouteAllowed = useCallback((route: string): boolean => {
    if (!user) return false;
    const context = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role || 'Student',
      is_superuser: user.is_superuser || false,
      is_staff: user.is_staff || false,
      organizationId: user.organization?.id,
      branchId: user.branch?.id,
      permissions,
    };
    return isRouteAuthorized(route, context).authorized;
  }, [user, permissions]);

  const value: AuthContextType = {
    isAuthenticated,
    user,
    token,
    baseUrl,
    permissions,
    hasPermission,
    isRouteAllowed,
    login,
    logout,
    setBaseUrl,
    refreshAuthSession,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
