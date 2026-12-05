import React, { useMemo } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { useFonts } from "expo-font";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { NetworkProvider } from "@/contexts/NetworkContext";
import { GlobalFiltersProvider } from "@/contexts/GlobalFiltersContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { MockPreviewIndicator } from "@/components/MockPreviewIndicator";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AccessDeniedScreen } from "@/components/AccessDeniedScreen";
import { isRouteAuthorized, PUBLIC_ROUTES } from "@/authorization";

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const pathname = usePathname();
  const { user, permissions, isLoading, isAuthenticated } = useAuth();

  const isPublicPath = useMemo(() => {
    const normalizedPath = (pathname || '/').split('?')[0].replace(/\/$/, '') || '/';
    return normalizedPath === '/' || PUBLIC_ROUTES.some((p) => p.test(normalizedPath));
  }, [pathname]);

  const isProtectedDenied = useMemo(() => {
    if (isLoading || !pathname) {
      return null;
    }
    if (isPublicPath) {
      return null;
    }

    if (!isAuthenticated || !user) {
      return {
        authorized: false,
        reason: 'Authentication required to access this screen.',
      };
    }

    const context = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role || 'Student',
      is_superuser: Boolean(user.is_superuser),
      is_staff: Boolean(user.is_staff),
      organizationId: user.organization?.id,
      branchId: user.branch?.id,
      permissions,
    };
    const check = isRouteAuthorized(pathname, context);
    if (!check.authorized) {
      return check;
    }
    return null;
  }, [pathname, isPublicPath, user, permissions, isLoading, isAuthenticated]);

  // Hold protected route subtree while AsyncStorage/session restores so unauthorized requests or app/index redirects cannot flash
  if (isLoading && !isPublicPath) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <StatusBar style={isDark ? "light" : "dark"} />
      </View>
    );
  }

  if (isProtectedDenied) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <OfflineBanner />
        <AccessDeniedScreen route={pathname} reason={isProtectedDenied.reason} />
        <MockPreviewIndicator />
        <StatusBar style={isDark ? "light" : "dark"} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="splash" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding/index"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth/organisation-email"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth/login"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth/redirector"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={isDark ? "light" : "dark"} />
      <MockPreviewIndicator />
    </View>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded && Platform.OS !== 'web') {
    return null;
  }

  return (
    <ThemeProvider>
      <NetworkProvider>
        <ErrorBoundary>
          <AuthProvider>
            <GlobalFiltersProvider>
              <RootNavigator />
            </GlobalFiltersProvider>
          </AuthProvider>
        </ErrorBoundary>
      </NetworkProvider>
    </ThemeProvider>
  );
}
