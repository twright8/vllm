# Paws Out - Dog Walker Signal App

A privacy-first Android app that lets dog walkers signal when they're getting ready for or currently on a walk, so nearby dog walkers can find walking buddies — without sharing any personal information.

## Features

- **Traffic Light Status**: Home → Getting Ready → Walking!
- **Dog-Only Profiles**: Dog name, breed, size, energy level, and compatibility tags — zero human info
- **Neighborhood Beacon**: See nearby dogs that are active (simulated in v1)
- **Compatibility Tags**: Friendly, Shy, Puppy, Senior, Good w/ Small, Good w/ Big, Nervous, Playful, On-Leash Only
- **Paw Prints Map**: Visual map showing where dogs are in your area
- **Favorite Dogs**: Bookmark dogs you'd like to walk alongside
- **Anonymous Dog Chat**: Message other walkers through dog profiles
- **Walk Timer**: Track how long you've been out
- **Privacy First**: No human names, no phone numbers, no exact locations

## Building

### Prerequisites
- Android Studio (Arctic Fox or later)
- JDK 8+
- Android SDK 34

### Steps
1. Open `dog-walker-app/` in Android Studio
2. Sync Gradle
3. Build → Build APK
4. Install on your device

## Architecture

- **Android WebView** shell wrapping a responsive HTML/CSS/JS frontend
- **localStorage** for persistence (v1)
- **Geolocation API** for positioning
- Simulated nearby dogs for demo purposes

## Future Enhancements

- Firebase backend for real-time dog status sharing
- Push notifications when favorites start walking
- Photo uploads for dog profiles
- Walking route sharing
- Dog park check-ins
- Weather integration
