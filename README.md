# Campus Navigation System

A web app that guides new students, faculty and visitors around **Malnad College of Engineering, Hassan**. Search for a place and it walks you there from your live location, with turn-by-turn voice directions.

**Live demo:** [mce-campus-navigation-system.netlify.app](https://mce-campus-navigation-system.netlify.app)

## Features

- Search 25+ campus places: departments, office, library, canteen, hostels, sports courts, parking and gates
- Shortest walking route from your live GPS location, drawn on a satellite map
- Turn-by-turn guidance, e.g. "In 15 metres, the Canteen is on your right"
- Spoken English directions and automatic re-routing if you go the wrong way
- Walkway Editor to map the real campus roads

## How it works

The campus roads are stored as a graph of junctions and paths. The app uses the **A\* algorithm** to find the shortest route, compass bearings to detect turns, and a cross-product test to tell whether a landmark is on your left or right.

## Tech stack

HTML, CSS, JavaScript, Leaflet.js, Geolocation API, Web Speech API, Netlify

## Run locally

Open the `Campus Navigation System` folder in VS Code and run `index.html` with the Live Server extension.

## Author

Samruddhi H S, Computer Science and Engineering, Malnad College of Engineering, Hassan
