plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.faresite.launcher"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.faresite.launcher"
        minSdk = 26
        targetSdk = 35
        // FARE_VERSION lo pone el flujo apps-fare.yml (100 + número de corrida, por encima de la v52 vieja)
        versionCode = (System.getenv("FARE_VERSION") ?: System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("FARE_VERSION") ?: System.getenv("GITHUB_RUN_NUMBER") ?: "0")
        // FARE_BETA=1: app aparte ("Launcher Fare Beta") que se instala junto a la oficial
        val beta = System.getenv("FARE_BETA") == "1"
        if (beta) applicationIdSuffix = ".beta"
        manifestPlaceholders["appLabel"] = if (beta) "Launcher Fare Beta" else "Launcher Fare"
        // Las actualizaciones salen de Cloudflare (el repo es privado): Beta = beta.apps-fare.pages.dev
        buildConfigField("String", "UPDATE_URL", if (beta) "\"https://beta.apps-fare.pages.dev/launcher/version.json\"" else "\"https://apps-fare.pages.dev/launcher/version.json\"")
    }

    // Llave fija (la guarda GitHub Actions) para que cada versión se instale encima de la anterior
    val ks = System.getenv("FARE_KEYSTORE")?.let { file(it) }?.takeIf { it.exists() }
    signingConfigs {
        if (ks != null) create("fare") {
            storeFile = ks
            storePassword = System.getenv("FARE_KEY_PASS")
            keyAlias = "fare"
            keyPassword = System.getenv("FARE_KEY_PASS")
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            if (ks != null) signingConfig = signingConfigs.getByName("fare")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { compose = true; buildConfig = true }
}

dependencies {
    val bom = platform("androidx.compose:compose-bom:2025.02.00")
    implementation(bom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.1")
}
