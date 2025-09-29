"use strict";

//---------------
function View3D() {
    this.position = new Vector3D();
    this.scale = ZERO;
    this.rotation = new Vector3D(); // Euler angles for 3D rotation
    this.focalLength = 800; // For perspective projection
    this.renderMode = "canvas2d"; // "canvas2d" or "webgl"

    // Camera properties
    this.camera = {
        position: new Vector3D(),
        target: new Vector3D(),
        up: new Vector3D()
    };

    //------------------------
    this.initialize = function () {
        this.position.clear();
        this.scale = ONE;
        this.rotation.clear();

        // Initialize camera
        this.camera.position.setXYZ(0, 0, 500);
        this.camera.target.clear();
        this.camera.up.setXYZ(0, 1, 0);

        // Use safe viewport dimensions
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;
        this.focalLength = Math.min(currentViewportWidth, currentViewportHeight);
    }

    //------------------------
    this.update = function () {
        // Auto-rotation for demo purposes (can be disabled)
        // this.rotation.y += 0.01;
    }

    //------------------------
    // Project 3D point to 2D screen coordinates
    //------------------------
    this.project3DTo2D = function (point3D) {
        // Apply view transformations
        let transformed = this.transformPoint(point3D);

        // Perspective projection
        let distance = this.focalLength + transformed.z;
        let perspective = this.focalLength / Math.max(distance, 1); // Avoid division by zero

        // Use safe viewport dimensions
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;

        let screenX = currentViewportWidth * 0.5 + transformed.x * perspective * this.scale;
        let screenY = currentViewportHeight * 0.5 + transformed.y * perspective * this.scale;

        return {
            x: screenX,
            y: screenY,
            z: transformed.z,
            perspective: perspective,
            visible: distance > 0
        };
    }

    //------------------------
    // Transform point by view matrix
    //------------------------
    this.transformPoint = function (point3D) {
        // For now, simple translation and rotation
        // In a full implementation, this would use proper matrix transformations
        let transformed = new Vector3D();
        transformed.copyFrom(point3D);

        // Apply position offset
        transformed.subtract(this.position);

        // Apply rotation (simplified - in practice would use rotation matrices)
        if (this.rotation.x !== 0 || this.rotation.y !== 0 || this.rotation.z !== 0) {
            transformed = this.applyRotation(transformed);
        }

        return transformed;
    }

    //------------------------
    // Apply rotation transformations
    //------------------------
    this.applyRotation = function (point) {
        let result = new Vector3D();
        result.copyFrom(point);

        // Rotate around Y axis (yaw)
        if (this.rotation.y !== 0) {
            let cos_y = Math.cos(this.rotation.y);
            let sin_y = Math.sin(this.rotation.y);
            let x = result.x * cos_y - result.z * sin_y;
            let z = result.x * sin_y + result.z * cos_y;
            result.x = x;
            result.z = z;
        }

        // Rotate around X axis (pitch)
        if (this.rotation.x !== 0) {
            let cos_x = Math.cos(this.rotation.x);
            let sin_x = Math.sin(this.rotation.x);
            let y = result.y * cos_x - result.z * sin_x;
            let z = result.y * sin_x + result.z * cos_x;
            result.y = y;
            result.z = z;
        }

        // Rotate around Z axis (roll)
        if (this.rotation.z !== 0) {
            let cos_z = Math.cos(this.rotation.z);
            let sin_z = Math.sin(this.rotation.z);
            let x = result.x * cos_z - result.y * sin_z;
            let y = result.x * sin_z + result.y * cos_z;
            result.x = x;
            result.y = y;
        }

        return result;
    }

    //------------------------
    // Set camera position and orientation
    //------------------------
    this.setCameraPosition = function (x, y, z) {
        this.camera.position.setXYZ(x, y, z);
    }

    this.setCameraTarget = function (x, y, z) {
        this.camera.target.setXYZ(x, y, z);
    }

    //------------------------
    // Camera controls
    //------------------------
    this.orbitCamera = function (deltaX, deltaY) {
        // Orbit camera around target
        this.rotation.y += deltaX * 0.01;
        this.rotation.x += deltaY * 0.01;

        // Clamp pitch to avoid gimbal lock
        this.rotation.x = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, this.rotation.x));
    }

    this.zoomCamera = function (delta) {
        // Zoom by adjusting the scale factor
        // Positive delta zooms in, negative delta zooms out
        let zoomFactor = 1.0 + (delta * 0.001);
        this.scale *= zoomFactor;

        // Clamp scale to reasonable bounds
        this.scale = Math.max(0.1, Math.min(10.0, this.scale));
    }

    //------------------------
    // WebGL/Three.js compatibility
    //------------------------
    this.getViewMatrix = function () {
        // Return view matrix for WebGL rendering
        // This would be implemented when adding WebGL support
        return {
            position: this.camera.position,
            target: this.camera.target,
            up: this.camera.up,
            fov: 75,
            aspect: (typeof viewportWidth3D !== 'undefined' && typeof viewportHeight3D !== 'undefined') ?
                viewportWidth3D / viewportHeight3D : 800 / 600,
            near: 0.1,
            far: 2000
        };
    }

    //------------------------
    // Depth sorting for proper 2D rendering
    //------------------------
    this.sortParticlesByDepth = function (particles) {
        // Sort particles by Z depth for proper rendering order
        return particles.sort((a, b) => {
            let depthA = this.transformPoint(a.position).z;
            let depthB = this.transformPoint(b.position).z;
            return depthB - depthA; // Render far to near
        });
    }

    //------------------------
    // Utility methods
    //------------------------
    this.getDepthAt = function (point3D) {
        return this.transformPoint(point3D).z;
    }

    this.isPointVisible = function (point3D) {
        let projected = this.project3DTo2D(point3D);
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;

        return projected.visible &&
            projected.x >= 0 && projected.x <= currentViewportWidth &&
            projected.y >= 0 && projected.y <= currentViewportHeight;
    }

    //------------------------
    // Convert screen coordinates to world coordinates at a given depth
    //------------------------
    this.screenToWorld = function (screenX, screenY, worldZ) {
        // Use safe viewport dimensions
        let currentViewportWidth = (typeof viewportWidth3D !== 'undefined') ? viewportWidth3D : 800;
        let currentViewportHeight = (typeof viewportHeight3D !== 'undefined') ? viewportHeight3D : 600;

        // Calculate perspective factor at the given depth
        let distance = this.focalLength + worldZ;
        let perspective = this.focalLength / Math.max(distance, 1);

        // Convert screen coordinates to world coordinates
        // Screen coordinates are relative to top-left, world coordinates are centered
        let worldX = (screenX - currentViewportWidth * 0.5) / (perspective * this.scale);
        let worldY = (screenY - currentViewportHeight * 0.5) / (perspective * this.scale);

        // Apply inverse transformations
        let worldPoint = new Vector3D();
        worldPoint.setXYZ(worldX, worldY, worldZ);

        // Apply inverse rotation
        if (this.rotation.x !== 0 || this.rotation.y !== 0 || this.rotation.z !== 0) {
            worldPoint = this.applyInverseRotation(worldPoint);
        }

        // Apply inverse position offset
        worldPoint.add(this.position);

        return worldPoint;
    }

    //------------------------
    // Apply inverse rotation transformations
    //------------------------
    this.applyInverseRotation = function (point) {
        let result = new Vector3D();
        result.copyFrom(point);

        // Apply rotations in reverse order with negative angles

        // Inverse rotate around Z axis (roll)
        if (this.rotation.z !== 0) {
            let cos_z = Math.cos(-this.rotation.z);
            let sin_z = Math.sin(-this.rotation.z);
            let x = result.x * cos_z - result.y * sin_z;
            let y = result.x * sin_z + result.y * cos_z;
            result.x = x;
            result.y = y;
        }

        // Inverse rotate around X axis (pitch)
        if (this.rotation.x !== 0) {
            let cos_x = Math.cos(-this.rotation.x);
            let sin_x = Math.sin(-this.rotation.x);
            let y = result.y * cos_x - result.z * sin_x;
            let z = result.y * sin_x + result.z * cos_x;
            result.y = y;
            result.z = z;
        }

        // Inverse rotate around Y axis (yaw)
        if (this.rotation.y !== 0) {
            let cos_y = Math.cos(-this.rotation.y);
            let sin_y = Math.sin(-this.rotation.y);
            let x = result.x * cos_y - result.z * sin_y;
            let z = result.x * sin_y + result.z * cos_y;
            result.x = x;
            result.z = z;
        }

        return result;
    }

    //------------------------
    // 2D compatibility mode
    //------------------------
    this.enable2DMode = function () {
        this.position.clear();
        this.rotation.clear();
        this.scale = ONE;
        this.camera.position.setXYZ(0, 0, this.focalLength);
    }

    this.enable3DMode = function () {
        this.camera.position.setXYZ(0, 0, 500);
        this.rotation.clear();
    }
}