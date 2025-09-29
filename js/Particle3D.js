"use strict";

const PARTICLE_RADIUS_3D = 2.7;

//----------------------
function Particle3D() {
    const DEFAULT_FRICTION = 0.2;

    this.position = new Vector3D();
    this.velocity = new Vector3D();
    this.forces = new Array(MAX_FORCE_STEPS);

    let viewPositionX = 800; // Default value, will be updated by viewport
    let viewPositionY = 600; // Default value, will be updated by viewport
    let viewPositionZ = 0; // New Z coordinate for 3D

    let _red = ZERO;
    let _green = ZERO;
    let _blue = ZERO;
    let _alpha = ZERO;
    let _color = "rgb( 128, 128, 128 )";
    let _friction = DEFAULT_FRICTION;

    let _halo = false;
    let _haloAlpha = ZERO;
    let _haloRadius = ZERO;

    _halo = false;
    _haloAlpha = 0.1;
    _haloRadius = PARTICLE_RADIUS_3D * 3.0;

    for (let f = 0; f < MAX_FORCE_STEPS; f++) {
        this.forces[f] = new Vector3D();
    }

    //------------------------
    this.update = function () {
        //---------------------------------------
        // friction
        //---------------------------------------
        this.velocity.scale(ONE - _friction);

        //---------------------------------------
        // update position by velocity
        //---------------------------------------
        this.position.add(this.velocity);

        //---------------------------------------
        // wall collisions (3D boundaries)
        //---------------------------------------
        this.updateWallCollisions();
    }

    //-------------------------------------
    this.updateWallCollisions = function () {
        let r = PARTICLE_RADIUS_3D + 2;

        // Get current viewport dimensions safely
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;

        // X boundaries (centered coordinate system)
        if (this.position.x < -currentViewportWidth / 2 + r) {
            this.position.x = -currentViewportWidth / 2 + r;
            if (this.velocity.x < ZERO) { this.velocity.x *= -ONE; }
        }
        else if (this.position.x > currentViewportWidth / 2 - r) {
            this.position.x = currentViewportWidth / 2 - r;
            if (this.velocity.x > ZERO) { this.velocity.x *= -ONE; }
        }

        // Y boundaries (centered coordinate system)
        if (this.position.y < -currentViewportHeight / 2 + r) {
            this.position.y = -currentViewportHeight / 2 + r;
            if (this.velocity.y < ZERO) { this.velocity.y *= -ONE; }
        }
        else if (this.position.y > currentViewportHeight / 2 - r) {
            this.position.y = currentViewportHeight / 2 - r;
            if (this.velocity.y > ZERO) { this.velocity.y *= -ONE; }
        }

        // Z boundaries (depth)
        let maxDepth = Math.min(currentViewportWidth, currentViewportHeight); // Use smaller dimension for depth
        if (this.position.z < -maxDepth / 2 + r) {
            this.position.z = -maxDepth / 2 + r;
            if (this.velocity.z < ZERO) { this.velocity.z *= -ONE; }
        }
        else if (this.position.z > maxDepth / 2 - r) {
            this.position.z = maxDepth / 2 - r;
            if (this.velocity.z > ZERO) { this.velocity.z *= -ONE; }
        }
    }

    //----------------------------------------------------------------------------
    // setters
    //----------------------------------------------------------------------------
    this.setPosition = function (x, y, z) { this.position.setXYZ(x, y, z || 0); }
    this.setPositionXY = function (x, y) { this.position.setXY(x, y); } // 2D compatibility
    this.setColor = function (c) { _color = c; }
    this.setFriction = function (f) { _friction = f; }
    this.setHalo = function (h) { _halo = h; }

    //------------------------------------------
    this.setColorRGBA = function (r, g, b, a) {
        _red = r;
        _green = g;
        _blue = b;
        _alpha = a;

        _color = "rgba( " + _red + ", " + _green + ", " + _blue + ", " + _alpha + " )"
    }

    //---------------------------------
    this.addForce = function (x, y, z) {
        this.velocity.addXYZ(x, y, z || 0);
    }

    //---------------------------------
    this.addForceXY = function (x, y) {
        this.velocity.addXY(x, y);
    }

    //------------------------------
    this.render = function (view, canvasContext) {
        // Use the passed canvas context or fall back to global canvas
        let ctx = canvasContext || (typeof canvas !== 'undefined' ? canvas : null);
        if (!ctx) {
            console.error("No canvas context available for rendering");
            return;
        }

        // Get current viewport dimensions safely
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;

        // Use the 3D view's projection system instead of manual calculation
        let projected = view.project3DTo2D(this.position);

        let x = projected.x;
        let y = projected.y;
        let s = PARTICLE_RADIUS_3D * projected.perspective * view.scale;

        // Adjust alpha based on depth for depth perception
        let depthAlpha = this.calculateDepthAlpha();
        let adjustedColor = this.getDepthAdjustedColor(depthAlpha);

        ctx.fillStyle = adjustedColor;
        ctx.beginPath();
        ctx.arc(x, y, s, 0, Math.PI * 2, false);
        ctx.fill();
        ctx.closePath();

        if (_halo) {
            let haloAlpha = _haloAlpha * depthAlpha;
            ctx.fillStyle = "rgba( " + _red + ", " + _green + ", " + _blue + ", " + haloAlpha + ")";

            ctx.beginPath();
            ctx.arc(x, y, _haloRadius * projected.perspective, 0, Math.PI * 2, false);
            ctx.fill();
            ctx.closePath();
        }
    }

    //------------------------------
    // 3D perspective calculation
    //------------------------------
    this.calculatePerspective = function () {
        // Simple perspective projection
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;
        let focalLength = Math.min(currentViewportWidth, currentViewportHeight);
        let distance = focalLength + this.position.z;
        return focalLength / Math.max(distance, 1); // Avoid division by zero
    }

    //------------------------------
    // Depth-based alpha calculation
    //------------------------------
    this.calculateDepthAlpha = function () {
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;
        let maxDepth = Math.min(currentViewportWidth, currentViewportHeight) / 2;
        let normalizedDepth = (this.position.z + maxDepth) / (2 * maxDepth);
        // Particles further back (negative z) are more transparent
        return Math.max(0.1, Math.min(1.0, normalizedDepth * 0.8 + 0.2));
    }

    //------------------------------
    // Get color adjusted for depth
    //------------------------------
    this.getDepthAdjustedColor = function (depthAlpha) {
        let adjustedAlpha = _alpha * depthAlpha;
        return "rgba( " + _red + ", " + _green + ", " + _blue + ", " + adjustedAlpha + " )";
    }

    //------------------------------
    // WebGL/Three.js compatibility methods
    //------------------------------
    this.getPosition3D = function () {
        return { x: this.position.x, y: this.position.y, z: this.position.z };
    }

    this.getColor = function () {
        return { r: _red / 255, g: _green / 255, b: _blue / 255, a: _alpha };
    }

    this.getRadius = function () {
        return PARTICLE_RADIUS_3D;
    }
}