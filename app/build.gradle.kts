plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val unityGameId: String = System.getenv("UNITY_GAME_ID") ?: ""
val unityTestMode: Boolean = (System.getenv("UNITY_TEST_MODE") ?: "true").toBoolean()

android {
    namespace = "com.mrpickle.peakchaos"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mrpickle.peakchaos"
        minSdk = 24
        targetSdk = 34
        versionCode = 8
        versionName = "4.1.0"
        buildConfigField("String", "UNITY_GAME_ID", "\"$unityGameId\"")
        buildConfigField("boolean", "UNITY_TEST_MODE", "$unityTestMode")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ".debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("com.unity3d.ads:unity-ads:4.12.1")
}
