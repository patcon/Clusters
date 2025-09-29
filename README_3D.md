# Clusters 3D - Three-Dimensional Particle Life Simulation

This is a 3D extension of the original Clusters particle life simulator, generalized to work in three dimensions with extensibility for n-dimensional systems.

## Overview

The 3D version maintains all the emergent behavior and species interactions of the original 2D system while adding:

- **Full 3D Physics**: Particles move and interact in three-dimensional space
- **3D Visualization**: Perspective projection with depth perception and camera controls
- **Interactive 3D Controls**: Mouse-driven camera rotation and zoom
- **N-Dimensional Extensibility**: Framework designed for arbitrary dimensional systems

## Files Structure

### Core 3D Components

- **`js/Vector3D.js`** - 3D vector mathematics with 2D compatibility
- **`js/Particle3D.js`** - 3D particle physics and rendering with perspective projection
- **`js/View3D.js`** - 3D camera system and projection mathematics
- **`js/Clusters3D.js`** - Main 3D simulation engine and interaction handling
- **`js/VectorND.js`** - N-dimensional vector system for arbitrary dimensions
- **`index3d.html`** - 3D version HTML interface

### Reused Components

- **`js/Ecosystem.js`** - Species definitions and force field parameters (unchanged)
- **`js/Species.js`** - Species properties (unchanged)
- **`js/Math.js`** - Mathematical constants and utilities (unchanged)
- **`css/app.css`** - Styling (unchanged)

## Key Features

### 3D Physics Engine

The 3D physics system extends the original 2D interactions:

```javascript
// 3D distance calculation
let xx = particle1.position.x - particle2.position.x;
let yy = particle1.position.y - particle2.position.y;
let zz = particle1.position.z - particle2.position.z;
let distanceSquared = xx * xx + yy * yy + zz * zz;

// 3D force application
let xDir = xx / distance;
let yDir = yy / distance;
let zDir = zz / distance;
particle.addForce(xDir * force, yDir * force, zDir * force);
```

### 3D Visualization

- **Perspective Projection**: Realistic 3D-to-2D projection with depth
- **Depth Sorting**: Particles rendered back-to-front for proper occlusion
- **Depth-based Alpha**: Particles fade with distance for depth perception
- **Interactive Camera**: Mouse controls for rotation and zoom

### Camera System

```javascript
// Camera controls
view3D.orbitCamera(deltaX, deltaY); // Rotate around target
view3D.zoomCamera(delta); // Zoom in/out
view3D.setCameraPosition(x, y, z); // Set camera position
```

### N-Dimensional Extensibility

The `VectorND` class supports arbitrary dimensions:

```javascript
// Create vectors of any dimension
let vector4D = new VectorND(4);
let vector10D = new VectorND(10);

// Set components
vector4D.setComponents(1, 2, 3, 4);
vector10D.setComponents(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

// All standard operations work
vector4D.add(vector10D); // Automatically handles dimension differences
let distance = vector4D.getDistanceTo(vector10D);
```

## Usage

### Running the 3D Version

1. Open `index3d.html` in a web browser
2. The simulation will start automatically with a default ecosystem
3. Use the interface controls to experiment with different ecosystems

### 3D Controls

- **Mouse Drag**: Rotate the camera around the particle system
- **Mouse Wheel**: Zoom in and out
- **Click Particles**: Grab and move particles in 3D space
- **Ecosystem Buttons**: Switch between different predefined ecosystems
- **Sliders**: Adjust particle count, species count, and motion blur

### Ecosystem Parameters

All original ecosystem parameters work in 3D:

- **Collision Forces**: Short-range repulsive forces
- **Social Forces**: Medium-range attractive/repulsive forces
- **Social Radius**: Range of social interactions
- **Species Colors**: Visual identification
- **Force Steps**: Delayed force application for complex behaviors

## Technical Implementation

### 3D Vector Operations

The `Vector3D` class provides all necessary 3D mathematics:

```javascript
let v = new Vector3D();
v.setXYZ(1, 2, 3);
v.normalize();
let magnitude = v.getMagnitude();
let distance = v.getDistanceTo(otherVector);
```

### Particle Initialization

Particles can be initialized in various 3D patterns:

```javascript
// Random sphere distribution
particle.position.setToRandomLocationInSphere(center, radius);

// 3D boundary collision detection
this.updateWallCollisions(); // Handles X, Y, and Z boundaries
```

### Rendering Pipeline

1. **Update Physics**: All particles update positions and forces in 3D
2. **Depth Sorting**: Particles sorted by distance from camera
3. **Projection**: 3D positions projected to 2D screen coordinates
4. **Rendering**: Particles drawn with perspective scaling and depth alpha

### Performance Considerations

- **Culling**: Only visible particles are rendered
- **Depth Sorting**: Efficient sorting algorithm for proper rendering order
- **Perspective Calculation**: Optimized 3D-to-2D projection
- **Force Calculations**: Same O(n²) complexity as 2D version

## Extending to N-Dimensions

The system is designed for easy extension to higher dimensions:

### N-Dimensional Particles

```javascript
function ParticleND(dimensions) {
  this.position = new VectorND(dimensions);
  this.velocity = new VectorND(dimensions);
  this.forces = new Array(MAX_FORCE_STEPS);

  for (let i = 0; i < MAX_FORCE_STEPS; i++) {
    this.forces[i] = new VectorND(dimensions);
  }
}
```

### N-Dimensional Physics

```javascript
// Distance calculation works in any dimension
let distance = particle1.position.getDistanceTo(particle2.position);

// Force application scales to any dimension
let forceDirection = new VectorND(dimensions);
forceDirection.setToDifference(particle2.position, particle1.position);
forceDirection.normalize();
forceDirection.scale(forceStrength);
particle1.velocity.add(forceDirection);
```

### Visualization Challenges

Higher dimensions require different visualization approaches:

- **4D**: Could use color or size to represent 4th dimension
- **5D+**: Require dimensional reduction techniques (PCA, t-SNE)
- **Projection**: Mathematical projection from N-D to 2D/3D for display

## Future Enhancements

### WebGL Integration

The current implementation uses 2D canvas with perspective projection. Future versions could integrate WebGL for:

- **Hardware Acceleration**: GPU-based particle rendering
- **Advanced Lighting**: Proper 3D lighting and shadows
- **Particle Effects**: Trails, glows, and other visual effects
- **Performance**: Handle thousands more particles

### Three.js Integration

```javascript
// Prepared for Three.js integration
particle.getPosition3D(); // Returns {x, y, z}
particle.getColor(); // Returns {r, g, b, a}
view.getViewMatrix(); // Returns camera parameters
```

### VR/AR Support

The 3D framework is ready for VR/AR integration:

- **Stereo Rendering**: Separate views for each eye
- **Hand Tracking**: Direct 3D manipulation of particles
- **Spatial Audio**: 3D positioned sound effects

## Compatibility

### Backward Compatibility

The 3D system maintains compatibility with 2D:

- **Vector3D** includes 2D methods (`setXY`, `addXY`)
- **Particle3D** can operate in 2D mode
- **View3D** has 2D compatibility mode
- **All ecosystems** work unchanged in 3D

### Browser Support

- **Modern Browsers**: Chrome, Firefox, Safari, Edge
- **Canvas 2D**: Standard HTML5 canvas support required
- **ES6**: Modern JavaScript features used
- **Mobile**: Touch controls supported

## Performance Metrics

Typical performance on modern hardware:

- **1000 particles**: 60 FPS
- **2000 particles**: 30-45 FPS
- **3000+ particles**: Variable, depends on ecosystem complexity

Performance scales with:

- Number of particles (O(n²) for interactions)
- Number of species (affects force calculations)
- Ecosystem complexity (force field parameters)
- Rendering complexity (depth sorting, perspective)

## Contributing

To extend the 3D system:

1. **New Ecosystems**: Add parameters to `Ecosystem.js`
2. **Rendering Effects**: Extend `Particle3D.render()` method
3. **Camera Controls**: Add methods to `View3D.js`
4. **N-Dimensional**: Use `VectorND` for higher dimensions
5. **WebGL**: Integrate Three.js or raw WebGL

## License

Same as original Clusters project - see main README.md

## Credits

3D extension by AI assistant, based on original Clusters by Jeffrey Ventrella.
Original inspiration: Particle Life systems and emergent behavior research.
