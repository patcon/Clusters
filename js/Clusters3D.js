"use strict";

var canvasID3D = document.getElementById('clustersCanvas');
var canvas3D = canvasID3D.getContext('2d');
var canvasRectangle3D = canvasID3D.getBoundingClientRect();

const RIGHT_PANEL_WIDTH_3D = 400;
const MAX_GRABBED_3D = 100;

var viewportWidth3D = window.innerWidth - 20 - RIGHT_PANEL_WIDTH_3D;
var viewportHeight3D = window.innerHeight - 20;

canvasID3D.width = viewportWidth3D;
canvasID3D.height = viewportHeight3D;

//----------------------
function Clusters3D() {
    const MOUSE_RADIUS_3D = 30.0;
    const MOTION_BLUR_SLIDER_RES = 100;

    //----------------------------------	
    // rendering and animation
    //----------------------------------	
    const START_PAUSE = 50;

    //-------------------------
    function GrabbedParticle3D() {
        this.offset = new Vector3D();
        this.id = NULL_INDEX;
    }

    //------------------------------------------------
    // local variables
    //------------------------------------------------	
    let _particles3D = new Array(MAX_PARTICLES);
    let _view3D = new View3D();
    let _grabSet3D = new Array();
    let _grabState3D = 0;
    let _numGrabbed3D = 0;
    let _ecosystem3D = new Ecosystem(); // Reuse existing ecosystem
    let _mouseDown3D = false;
    let _frozen3D = false;
    let _mouseX3D = 0;
    let _mouseY3D = 0;
    let _updateFreq3D = 0;
    let _startClock3D = 0;
    let _renderMode3D = "canvas2d"; // "canvas2d" or "webgl"

    // 3D specific controls
    let _mouseLastX = 0;
    let _mouseLastY = 0;
    let _isDragging = false;
    let _shiftPressed = false;

    //--------------------------------------
    // create the array of 3D particles
    //--------------------------------------
    for (let i = 0; i < MAX_PARTICLES; i++) {
        _particles3D[i] = new Particle3D();
    }

    //--------------------------------------
    // create the 3D grab set
    //--------------------------------------
    for (let g = 0; g < MAX_GRABBED_3D; g++) {
        _grabSet3D[g] = new GrabbedParticle3D();
    }

    //-------------------------------------
    this.setCanvasSize = function (w, h) {
        viewportWidth3D = w - RIGHT_PANEL_WIDTH_3D;
        viewportHeight3D = h;

        canvasID3D.width = viewportWidth3D;
        canvasID3D.height = viewportHeight3D;
    }

    //----------------------------
    this.initialize = function () {
        //-------------------------
        // initialize ecosystem
        //-------------------------
        _ecosystem3D.initialize();

        //--------------------------------------
        // initialize the 3D particle array
        //--------------------------------------
        for (let i = 0; i < MAX_PARTICLES; i++) {
            _particles3D[i].species = 0;
            _particles3D[i].position.clear();
            _particles3D[i].velocity.clear();

            for (let f = 0; f < MAX_FORCE_STEPS; f++) {
                _particles3D[i].forces[f].clear();
            }
        }

        _updateFreq3D = 1;
        _startClock3D = 0;

        //-----------------------------------
        // initialize 3D view...
        //-----------------------------------
        _view3D.initialize();

        // Load a default 3D ecosystem
        this.loadEcosystem3D(ECO_SIMPLIFY); // Start with simple ecosystem for 3D

        //-----------------------------------------------------------------------
        // initialize sliders (reuse existing ones)
        //-----------------------------------------------------------------------
        document.getElementById('numParticlesSlider').min = MIN_PARTICLES;
        document.getElementById('numParticlesSlider').max = MAX_PARTICLES;
        document.getElementById('numSpeciesSlider').min = MIN_SPECIES;
        document.getElementById('numSpeciesSlider').max = MAX_SPECIES;
        document.getElementById('motionBlurSlider').min = 0;
        document.getElementById('motionBlurSlider').max = MOTION_BLUR_SLIDER_RES;

        document.getElementById("numParticlesInput").value = _ecosystem3D.numParticles;
        document.getElementById("numSpeciesInput").value = _ecosystem3D.numSpecies;
        document.getElementById("motionBlurInput").value = _ecosystem3D.blur;

        //------------------------------------------------
        // the first call to update starts the timer...
        //------------------------------------------------
        this.update();
    }

    //------------------------
    this.resize = function () {
        viewportWidth3D = window.innerWidth - 20 - RIGHT_PANEL_WIDTH_3D;
        viewportHeight3D = window.innerHeight - 20;

        canvasID3D.width = viewportWidth3D;
        canvasID3D.height = viewportHeight3D;
    }

    //------------------------
    this.update = function () {
        if (_startClock3D < START_PAUSE) {
            _startClock3D++;
        }
        else {
            if (!_frozen3D) {
                for (let i = 0; i < _ecosystem3D.numParticles; i++) {
                    _particles3D[i].update();

                    //------------------------------------
                    // update 3D particle interactions
                    //------------------------------------
                    this.updateParticleInteractions3D(i);

                    //----------------------------------------------------------
                    // scroll the array of force steps and apply delayed force
                    //----------------------------------------------------------
                    for (let s = 0; s < _ecosystem3D.species[_particles3D[i].species].steps; s++) {
                        _particles3D[i].forces[s].copyFrom(_particles3D[i].forces[s + 1]);
                    }

                    _particles3D[i].addForce(
                        _particles3D[i].forces[0].x,
                        _particles3D[i].forces[0].y,
                        _particles3D[i].forces[0].z
                    );
                }
            }
        }

        //-------------------------------------
        // check for grabbing particles...
        //-------------------------------------
        if (_mouseDown3D && !_shiftPressed) {
            if (_grabState3D === 0) {
                _grabState3D = 1;

                let grabIndex = 0;

                for (let i = 0; i < _ecosystem3D.numParticles; i++) {
                    // Project 3D position to 2D for mouse interaction
                    let projected = _view3D.project3DTo2D(_particles3D[i].position);
                    let xx = projected.x - _mouseX3D;
                    let yy = projected.y - _mouseY3D;

                    let distance = Math.sqrt(xx * xx + yy * yy);
                    if (distance < MOUSE_RADIUS_3D) {
                        if (grabIndex < MAX_GRABBED_3D - 1) {
                            _grabState3D = 2;
                            _grabSet3D[grabIndex].id = i;
                            // Store the screen offset for simpler calculation
                            _grabSet3D[grabIndex].offset.setXYZ(xx, yy, 0);
                            grabIndex++;
                        }
                    }
                }

                _numGrabbed3D = grabIndex;
            }
            else if (_grabState3D === 2) {
                //-------------------------------------------
                // move grabbed particles along in 3D space
                //-------------------------------------------
                for (let i = 0; i < _numGrabbed3D; i++) {
                    let particleId = _grabSet3D[i].id;
                    let currentDepth = _particles3D[particleId].position.z;

                    // Calculate target screen position with offset
                    let targetScreenX = _mouseX3D + _grabSet3D[i].offset.x;
                    let targetScreenY = _mouseY3D + _grabSet3D[i].offset.y;

                    // Convert target screen position to world coordinates at the particle's depth
                    let worldPos = _view3D.screenToWorld(targetScreenX, targetScreenY, currentDepth);

                    // Update particle position
                    _particles3D[particleId].setPosition(worldPos.x, worldPos.y, worldPos.z);
                }
            }
        }

        _view3D.update();

        //---------------------------
        // render everything...
        //---------------------------
        this.render3D(_view3D);

        //---------------------------
        // trigger next update...
        //---------------------------
        this.timer = setTimeout("clusters3D.update()", _updateFreq3D);
    }

    //--------------------------------------------
    this.updateParticleInteractions3D = function (i) {
        let x__ = 0.0;
        let y__ = 0.0;
        let z__ = 0.0; // New Z component
        let num = 0;

        //----------------------------------------------
        // scan through the other particles
        //----------------------------------------------
        for (let n = 0; n < _ecosystem3D.numParticles; n++) {
            if (n != i) {
                //-------------------------------------------------------------
                // calculate 3D distance
                //-------------------------------------------------------------
                let xx = _particles3D[n].position.x - _particles3D[i].position.x;
                let yy = _particles3D[n].position.y - _particles3D[i].position.y;
                let zz = _particles3D[n].position.z - _particles3D[i].position.z;

                let distanceSquared = xx * xx + yy * yy + zz * zz;

                let socialRadius = _ecosystem3D.species[_particles3D[i].species].socialRadius[_particles3D[n].species];

                if (distanceSquared < socialRadius * socialRadius) {
                    let distance = Math.sqrt(distanceSquared);

                    if (distance > ZERO) {
                        let xDir = xx / distance;
                        let yDir = yy / distance;
                        let zDir = zz / distance;

                        //---------------------------------------------------------------------------------------------
                        // collision in 3D
                        //---------------------------------------------------------------------------------------------
                        let collisionRadius = _ecosystem3D.species[_particles3D[i].species].collisionRadius[_particles3D[n].species];
                        if (distance < collisionRadius) {
                            let collisionForce
                                = (ONE - (distance / collisionRadius))
                                * _ecosystem3D.species[_particles3D[i].species].collisionForce[_particles3D[n].species];
                            _particles3D[i].addForce(-xDir * collisionForce, -yDir * collisionForce, -zDir * collisionForce);
                        }

                        let socialForce = _ecosystem3D.species[_particles3D[i].species].socialForce[_particles3D[n].species];

                        //--------------------------------------------------------------------------------------------
                        // ramp down (attenuate with distance)
                        //--------------------------------------------------------------------------------------------
                        if (_ecosystem3D.species[_particles3D[i].species].socialRamp[_particles3D[n].species]) {
                            socialForce *= (ONE - (distance / socialRadius));
                            socialForce *= 2;
                        }

                        x__ += xDir * socialForce;
                        y__ += yDir * socialForce;
                        z__ += zDir * socialForce; // 3D force component
                        num++;
                    }
                }
            }
        }

        let steps = _ecosystem3D.species[_particles3D[i].species].steps;

        if (num > 0) {
            if (_ecosystem3D.species[_particles3D[i].species].averageForces) {
                _particles3D[i].forces[steps].x = x__ / num;
                _particles3D[i].forces[steps].y = y__ / num;
                _particles3D[i].forces[steps].z = z__ / num;
            }
            else {
                _particles3D[i].forces[steps].x = x__ * _ecosystem3D.species[_particles3D[i].species].nonAverageForce;
                _particles3D[i].forces[steps].y = y__ * _ecosystem3D.species[_particles3D[i].species].nonAverageForce;
                _particles3D[i].forces[steps].z = z__ * _ecosystem3D.species[_particles3D[i].species].nonAverageForce;
            }
        }
        else {
            _particles3D[i].forces[steps].clear();
        }
    }

    //------------------------------
    this.render3D = function (view) {
        //---------------------------------------------------------------------
        // clear the screen
        //---------------------------------------------------------------------
        canvas3D.fillStyle = "rgba( 0, 0, 0, " + (1.0 - _ecosystem3D.blur) + " )";
        canvas3D.fillRect(0, 0, viewportWidth3D, viewportHeight3D);

        //-----------------------------------
        // sort particles by depth for proper rendering
        //-----------------------------------
        let visibleParticles = [];
        for (let i = 0; i < _ecosystem3D.numParticles; i++) {
            if (_view3D.isPointVisible(_particles3D[i].position)) {
                visibleParticles.push({
                    particle: _particles3D[i],
                    depth: _view3D.getDepthAt(_particles3D[i].position)
                });
            }
        }

        // Sort by depth (far to near)
        visibleParticles.sort((a, b) => b.depth - a.depth);

        //-----------------------------------
        // draw the particles in depth order
        //-----------------------------------	
        for (let i = 0; i < visibleParticles.length; i++) {
            visibleParticles[i].particle.render(view, canvas3D);
        }

        //-----------------------------------
        // draw the mouse cursor
        //-----------------------------------	
        if (_mouseDown3D) {
            if (_mouseX3D < viewportWidth3D) {
                canvas3D.lineWidth = 2;
                canvas3D.strokeStyle = "rgb( 100, 100, 100 )";
                canvas3D.beginPath();
                canvas3D.arc(_mouseX3D, _mouseY3D, MOUSE_RADIUS_3D, 0, Math.PI * 2, false);
                canvas3D.stroke();
            }

            canvas3D.clearRect(viewportWidth3D, 0, viewportWidth3D + 100, viewportHeight3D);
        }

        //------------------------------------
        // draw a frame around everything....
        //------------------------------------
        canvas3D.lineWidth = 1;
        canvas3D.strokeStyle = "rgb( 200, 200, 200 )";
        canvas3D.strokeRect(1, 1, viewportWidth3D - 1, viewportHeight3D - 1);

        //------------------------------------
        // draw 3D info
        //------------------------------------
        canvas3D.font = "12px Arial";
        canvas3D.fillStyle = "rgb( 200, 200, 200 )";
        canvas3D.fillText("3D Mode - Shift+Drag to rotate view", 10, 20);
        canvas3D.fillText("Particles: " + _ecosystem3D.numParticles, 10, 35);
        canvas3D.fillText("Visible: " + visibleParticles.length, 10, 50);
    }

    //-----------------------------
    this.togglePause = function () {
        _frozen3D = !_frozen3D;
    }

    //-------------------------------
    this.loadEcosystem3D = function (e) {
        //---------------------------
        // load that ecosystem!
        //---------------------------
        _ecosystem3D.loadEcosystem(e);

        //---------------------------------------------
        // 3D specific setup
        //---------------------------------------------
        _view3D.scale = _ecosystem3D.scale;
        _startClock3D = 0;
        _frozen3D = false;

        for (let i = 0; i < MAX_PARTICLES; i++) {
            _particles3D[i].species = Math.floor(Math.random() * _ecosystem3D.numSpecies);

            _particles3D[i].setColorRGBA
                (
                    _ecosystem3D.species[_particles3D[i].species].red,
                    _ecosystem3D.species[_particles3D[i].species].green,
                    _ecosystem3D.species[_particles3D[i].species].blue,
                    _ecosystem3D.species[_particles3D[i].species].alpha
                );

            _particles3D[i].setHalo(_ecosystem3D.species[_particles3D[i].species].halo);
            _particles3D[i].setFriction(_ecosystem3D.species[_particles3D[i].species].friction);
        }

        //-------------------------------------------------------
        // set the 3D positions of the particles...
        //-------------------------------------------------------
        this.initializeParticlePositions3D();

        //---------------------------------------
        // clear the viewport
        //---------------------------------------
        canvas3D.fillStyle = "rgba( 0, 0, 0 )";
        canvas3D.fillRect(0, 0, viewportWidth3D, viewportHeight3D);
    }

    //-----------------------------------------------------
    this.initializeParticlePositions3D = function () {
        //-----------------------------------------------
        // clear any remaining velocities and forces
        //-----------------------------------------------
        this.clearVelocitiesAndForces3D();

        //------------------------------------
        // 3D sphere initialization
        //------------------------------------
        let centerX = viewportWidth3D * 0.5;
        let centerY = viewportHeight3D * 0.5;
        let centerZ = 0;
        let radius = Math.min(viewportWidth3D, viewportHeight3D) * 0.2;

        for (let i = 0; i < MAX_PARTICLES; i++) {
            // Random position in sphere
            let center = new Vector3D();
            center.setXYZ(centerX - viewportWidth3D / 2, centerY - viewportHeight3D / 2, centerZ);
            _particles3D[i].position.setToRandomLocationInSphere(center, radius);
        }
    }

    //-------------------------------------------
    this.clearVelocitiesAndForces3D = function () {
        for (let i = 0; i < MAX_PARTICLES; i++) {
            _particles3D[i].velocity.clear();

            let steps = _ecosystem3D.species[_particles3D[i].species].steps;

            _particles3D[i].forces[steps].clear();
        }
    }

    //--------------------------------
    this.mouseDown3D = function (x, y) {
        _mouseDown3D = true;
        _mouseX3D = x;
        _mouseY3D = y;
        _mouseLastX = x;
        _mouseLastY = y;
        _isDragging = false;
    }

    //--------------------------------
    this.mouseMove3D = function (x, y) {
        _mouseX3D = x;
        _mouseY3D = y;

        if (_mouseDown3D && _shiftPressed && _grabState3D === 0) {
            // Camera rotation only when Shift is pressed
            let deltaX = x - _mouseLastX;
            let deltaY = y - _mouseLastY;
            _view3D.orbitCamera(deltaX, deltaY);
            _isDragging = true;
        }

        _mouseLastX = x;
        _mouseLastY = y;
    }

    //------------------------------
    this.mouseUp3D = function (x, y) {
        _mouseDown3D = false;
        _mouseX3D = x;
        _mouseY3D = y;

        _grabState3D = 0;
        _isDragging = false;
    }

    //------------------------------
    this.mouseWheel3D = function (delta) {
        // Invert delta so wheel up zooms in, wheel down zooms out
        _view3D.zoomCamera(-delta);
    }

    //------------------------------
    this.setShiftPressed = function (pressed) {
        _shiftPressed = pressed;
    }

    //------------------------------
    // Public interface methods
    //------------------------------
    this.onButtonSelected = function (id) {
        if (id === "buttonGems") { this.loadEcosystem3D(ECO_GEMS); }
        else if (id === "buttonAlliances") { this.loadEcosystem3D(ECO_ALLIANCES); }
        else if (id === "buttonMenace") { this.loadEcosystem3D(ECO_RED_MENACE); }
        else if (id === "buttonAcrobats") { this.loadEcosystem3D(ECO_ACROBATS); }
        else if (id === "buttonMitosis") { this.loadEcosystem3D(ECO_MITOSIS); }
        else if (id === "buttonPlanets") { this.loadEcosystem3D(ECO_PLANETS); }
        else if (id === "buttonPurple") { this.loadEcosystem3D(ECO_PURPLE); }
        else if (id === "buttonSimplify") { this.loadEcosystem3D(ECO_SIMPLIFY); }
        else if (id === "buttonField") { this.loadEcosystem3D(ECO_FIELD); }
        else if (id === "buttonBang") { this.loadEcosystem3D(ECO_BANG); }
        else if (id === "buttonDemo") { this.loadEcosystem3D(ECO_DEMO); }
        else if (id === "buttonPollack") { this.loadEcosystem3D(ECO_POLLACK); }
        else if (id === "buttonDream") { this.loadEcosystem3D(ECO_DREAM); }
        else if (id === "buttonColors") {
            _ecosystem3D.randomizeSpeciesColors();

            for (let i = 0; i < MAX_PARTICLES; i++) {
                _particles3D[i].setColorRGBA(
                    _ecosystem3D.species[_particles3D[i].species].red,
                    _ecosystem3D.species[_particles3D[i].species].green,
                    _ecosystem3D.species[_particles3D[i].species].blue,
                    _ecosystem3D.species[_particles3D[i].species].alpha
                );
            }
        }
        else if (id === "buttonFreeze") {
            this.togglePause();
        }
        else if (id === "buttonZap") {
            this.zap3D(40.0);
        }
    }

    //------------------------
    this.zap3D = function (z) {
        for (let i = 0; i < MAX_PARTICLES; i++) {
            let x = -z * ONE_HALF + Math.random() * z;
            let y = -z * ONE_HALF + Math.random() * z;
            let zVel = -z * ONE_HALF + Math.random() * z;

            _particles3D[i].velocity.setXYZ(x, y, zVel);
        }
    }

    //-------------------------------------
    this.onSliderChanged = function (id) {
        let min = document.getElementById(id).min;
        let max = document.getElementById(id).max;
        let val = document.getElementById(id).value;

        let fraction = (val - min) / (max - min);

        //console.log( "slider '" + id + "' changed: value = " + fraction );

        if (id === "numParticlesSlider") {
            _ecosystem3D.numParticles = MIN_PARTICLES + Math.floor(fraction * (MAX_PARTICLES - MIN_PARTICLES));
            document.getElementById("numParticlesInput").value = _ecosystem3D.numParticles;
        }
        else if (id === "numSpeciesSlider") {
            let newNumSpecies = MIN_SPECIES + Math.floor(fraction * (MAX_SPECIES - MIN_SPECIES));
            this.setNumSpecies3D(newNumSpecies);
            document.getElementById("numSpeciesInput").value = _ecosystem3D.numSpecies;
        }
        else if (id === "motionBlurSlider") {
            _ecosystem3D.blur = fraction;
            document.getElementById("motionBlurInput").value = _ecosystem3D.blur;
        }
    }

    //---------------------------------------------
    this.addToInputString = function (id, event) {
        //-------------------------------------------------
        // characters accumulate as the user types keys...
        //-------------------------------------------------
        let inputString = event.currentTarget.value;

        if (event.key === 'Enter') {
            if (id === "numParticlesInput") {
                let intValue = parseInt(inputString);

                _ecosystem3D.numParticles = intValue;

                if (_ecosystem3D.numParticles > MAX_PARTICLES) { _ecosystem3D.numParticles = MAX_PARTICLES; }
                if (_ecosystem3D.numParticles < MIN_PARTICLES) { _ecosystem3D.numParticles = MIN_PARTICLES; }

                document.getElementById("numParticlesInput").value = _ecosystem3D.numParticles;
                document.getElementById("numParticlesSlider").value = _ecosystem3D.numParticles;
            }
            else if (id === "numSpeciesInput") {
                let newNumSpecies = parseInt(inputString);

                if (newNumSpecies > MAX_SPECIES) { newNumSpecies = MAX_SPECIES; }
                if (newNumSpecies < MIN_SPECIES) { newNumSpecies = MIN_SPECIES; }

                this.setNumSpecies3D(newNumSpecies);

                document.getElementById("numSpeciesInput").value = _ecosystem3D.numSpecies;
                document.getElementById("numSpeciesSlider").value = _ecosystem3D.numSpecies;
            }
            else if (id === "motionBlurInput") {
                let floatValue = parseFloat(inputString);

                _ecosystem3D.blur = floatValue;

                let sliderValue = Math.floor(_ecosystem3D.blur * MOTION_BLUR_SLIDER_RES);
                document.getElementById('motionBlurSlider').value = sliderValue;
            }
        }
    }

    //------------------------------------------------
    // set num species for 3D
    //------------------------------------------------
    this.setNumSpecies3D = function (newNumSpecies) {
        //------------------------------------------------------------------------
        // hard to explain, but...if num species is the same, then do this...
        //------------------------------------------------------------------------
        if (newNumSpecies === _ecosystem3D.numSpecies) {
            for (let i = 0; i < MAX_PARTICLES; i++) {
                _particles3D[i].species = Math.floor(Math.random() * _ecosystem3D.numSpecies);
                _particles3D[i].setColorRGBA(
                    _ecosystem3D.species[_particles3D[i].species].red,
                    _ecosystem3D.species[_particles3D[i].species].green,
                    _ecosystem3D.species[_particles3D[i].species].blue,
                    _ecosystem3D.species[_particles3D[i].species].alpha
                );
            }
        }
        //------------------------------------------------------------------------
        // if numSpecies goes lower, then we have to change the particles with
        // now-bogus species values to lower values so they are within range.
        //------------------------------------------------------------------------
        if (newNumSpecies < _ecosystem3D.numSpecies) {
            _ecosystem3D.numSpecies = newNumSpecies;

            for (let i = 0; i < MAX_PARTICLES; i++) {
                if (_particles3D[i].species >= _ecosystem3D.numSpecies) {
                    _particles3D[i].species = Math.floor(Math.random() * _ecosystem3D.numSpecies);
                    _particles3D[i].setColorRGBA(
                        _ecosystem3D.species[_particles3D[i].species].red,
                        _ecosystem3D.species[_particles3D[i].species].green,
                        _ecosystem3D.species[_particles3D[i].species].blue,
                        _ecosystem3D.species[_particles3D[i].species].alpha
                    );
                }
            }
        }
        //-----------------------------------------------------------
        // if numSpecies goes higher, then we will change a subset
        // of existing particles to acquire the new  species values.
        //-----------------------------------------------------------
        else if (newNumSpecies > _ecosystem3D.numSpecies) {
            // reinit everyone's species...
            for (let i = 0; i < MAX_PARTICLES; i++) {
                _particles3D[i].species = Math.floor(Math.random() * newNumSpecies);
                _particles3D[i].setColorRGBA(
                    _ecosystem3D.species[_particles3D[i].species].red,
                    _ecosystem3D.species[_particles3D[i].species].green,
                    _ecosystem3D.species[_particles3D[i].species].blue,
                    _ecosystem3D.species[_particles3D[i].species].alpha
                );
            }

            _ecosystem3D.numSpecies = newNumSpecies;

            document.getElementById("numSpeciesSlider").value = _ecosystem3D.numSpecies;
            document.getElementById("numSpeciesInput").value = _ecosystem3D.numSpecies;
        }
    }
}

//-------------------------------
// 3D Event handlers
//-------------------------------
document.addEventListener('keydown', function (e) {
    if (e.keyCode === 16) { // Shift key
        if (typeof clusters3D !== 'undefined') {
            clusters3D.setShiftPressed(true);
        }
    }
    if (e.keyCode === 37) { /* left arrow */ }
    if (e.keyCode === 39) { /* right arrow */ }
});

document.addEventListener('keyup', function (e) {
    if (e.keyCode === 16) { // Shift key
        if (typeof clusters3D !== 'undefined') {
            clusters3D.setShiftPressed(false);
        }
    }
});

document.addEventListener('mousedown', function (e) {
    if (typeof clusters3D !== 'undefined') {
        clusters3D.mouseDown3D(e.pageX - canvasRectangle3D.left, e.pageY - canvasID3D.offsetTop);
    }
});

document.addEventListener('mousemove', function (e) {
    if (typeof clusters3D !== 'undefined') {
        clusters3D.mouseMove3D(e.pageX - canvasRectangle3D.left, e.pageY - canvasID3D.offsetTop);
    }
});

document.addEventListener('mouseup', function (e) {
    if (typeof clusters3D !== 'undefined') {
        clusters3D.mouseUp3D(e.pageX - canvasRectangle3D.left, e.pageY - canvasID3D.offsetTop);
    }
});

document.addEventListener('wheel', function (e) {
    if (typeof clusters3D !== 'undefined') {
        e.preventDefault();
        clusters3D.mouseWheel3D(e.deltaY);
    }
});

// Touch events for mobile
document.addEventListener('touchstart', function (e) {
    if (typeof clusters3D !== 'undefined') {
        e.preventDefault();
        const touch = e.touches[0];
        clusters3D.mouseDown3D(touch.pageX - canvasRectangle3D.left, touch.pageY - canvasID3D.offsetTop);
    }
});

document.addEventListener('touchmove', function (e) {
    if (typeof clusters3D !== 'undefined') {
        e.preventDefault();
        const touch = e.touches[0];
        clusters3D.mouseMove3D(touch.pageX - canvasRectangle3D.left, touch.pageY - canvasID3D.offsetTop);
    }
});

document.addEventListener('touchend', function (e) {
    if (typeof clusters3D !== 'undefined') {
        const touch = e.changedTouches[0];
        clusters3D.mouseUp3D(touch.pageX - canvasRectangle3D.left, touch.pageY - canvasID3D.offsetTop);
    }
});