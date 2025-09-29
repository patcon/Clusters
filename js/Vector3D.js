"use strict";

function Vector3D() {
    this.x = 0.0;
    this.y = 0.0;
    this.z = 0.0;

    //----------------------------------
    this.setXYZ = function (x_, y_, z_) {
        this.x = x_;
        this.y = y_;
        this.z = z_;
    }

    //----------------------------------
    this.setXY = function (x_, y_) {
        this.x = x_;
        this.y = y_;
        // z remains unchanged for 2D compatibility
    }

    //--------------------------
    this.copyFrom = function (v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z || 0.0; // Handle 2D vectors
    }

    //--------------------------------------
    this.addXYZ = function (x_, y_, z_) {
        this.x += x_;
        this.y += y_;
        this.z += z_;
    }

    //--------------------------------------
    this.addXY = function (x_, y_) {
        this.x += x_;
        this.y += y_;
        // z remains unchanged for 2D compatibility
    }

    //-----------------------
    this.set = function (p_) {
        this.x = p_.x;
        this.y = p_.y;
        this.z = p_.z || 0.0; // Handle 2D vectors
    }

    //----------------------------------------
    this.setToDifference = function (v1, v2) {
        this.x = v1.x - v2.x;
        this.y = v1.y - v2.y;
        this.z = (v1.z || 0.0) - (v2.z || 0.0);
    }

    //-------------------------------------------------------------------------------------------
    this.normalize = function () {
        let m = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);

        if (m > 0) {
            this.x /= m;
            this.y /= m;
            this.z /= m;
        }
        else {
            this.x = 1.0;
            this.y = 0.0;
            this.z = 0.0;
        }
    }

    //------------------------
    this.add = function (v) {
        this.x += v.x;
        this.y += v.y;
        this.z += (v.z || 0.0); // Handle 2D vectors
    }

    //---------------------------- 
    this.subtract = function (v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= (v.z || 0.0); // Handle 2D vectors
    }

    //-----------------------------------
    this.getMagnitude = function () {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    //-----------------------------------
    this.getMagnitudeSquared = function () {
        return this.x * this.x + this.y * this.y + this.z * this.z;
    }

    //-----------------------
    this.clear = function () {
        this.x = 0.0;
        this.y = 0.0;
        this.z = 0.0;
    }

    //-------------------------
    this.scale = function (s) {
        this.x *= s;
        this.y *= s;
        this.z *= s;
    }

    //----------------------------------------------
    this.addScaled = function (vectorToAdd, scale) {
        this.x += vectorToAdd.x * scale;
        this.y += vectorToAdd.y * scale;
        this.z += (vectorToAdd.z || 0.0) * scale; // Handle 2D vectors
    }

    //----------------------------------------------------------
    this.subtractScaled = function (vectorToSubtract, scale) {
        this.x -= vectorToSubtract.x * scale;
        this.y -= vectorToSubtract.y * scale;
        this.z -= (vectorToSubtract.z || 0.0) * scale; // Handle 2D vectors
    }

    //--------------------------
    this.dotWith = function (v) {
        return this.x * v.x + this.y * v.y + this.z * (v.z || 0.0);
    }

    //-----------------------------------------------------------
    this.setToRandomLocationInSphere = function (position, radius) {
        // Generate random point in unit sphere using rejection sampling
        let x, y, z, lengthSquared;
        do {
            x = 2.0 * Math.random() - 1.0;
            y = 2.0 * Math.random() - 1.0;
            z = 2.0 * Math.random() - 1.0;
            lengthSquared = x * x + y * y + z * z;
        } while (lengthSquared > 1.0);

        // Scale to desired radius and translate to position
        let scale = radius * Math.cbrt(Math.random()); // Cube root for uniform distribution
        this.x = position.x + x * scale;
        this.y = position.y + y * scale;
        this.z = position.z + z * scale;
    }

    //-----------------------------------------------------------
    this.setToRandomLocationInDisk = function (position, radius) {
        // 2D compatibility - sets z to position.z
        let radian = PI2 * Math.random();
        let magnitude = radius * Math.sqrt(Math.random());

        this.x = position.x + Math.sin(radian) * magnitude;
        this.y = position.y + Math.cos(radian) * magnitude;
        this.z = position.z || 0.0;
    }

    //-----------------------------------------------
    this.getDistanceSquaredTo = function (position) {
        let xx = this.x - position.x;
        let yy = this.y - position.y;
        let zz = this.z - (position.z || 0.0);
        return xx * xx + yy * yy + zz * zz;
    }

    //-----------------------------------------
    this.getDistanceTo = function (position) {
        let xx = this.x - position.x;
        let yy = this.y - position.y;
        let zz = this.z - (position.z || 0.0);
        return Math.sqrt(xx * xx + yy * yy + zz * zz);
    }

    //------------------------------------
    this.setToPerpendicular = function () {
        // For 3D, we need to choose an arbitrary perpendicular vector
        // We'll use the cross product with a reference vector
        let reference;

        // Choose reference vector that's not parallel to this vector
        if (Math.abs(this.x) < 0.9) {
            reference = { x: 1.0, y: 0.0, z: 0.0 };
        } else {
            reference = { x: 0.0, y: 1.0, z: 0.0 };
        }

        // Cross product: this × reference
        let px = this.y * reference.z - this.z * reference.y;
        let py = this.z * reference.x - this.x * reference.z;
        let pz = this.x * reference.y - this.y * reference.x;

        this.x = px;
        this.y = py;
        this.z = pz;
    }

    //------------------------------------
    this.crossProduct = function (v) {
        let cx = this.y * (v.z || 0.0) - this.z * v.y;
        let cy = this.z * v.x - this.x * (v.z || 0.0);
        let cz = this.x * v.y - this.y * v.x;

        this.x = cx;
        this.y = cy;
        this.z = cz;
    }

    //------------------------------------
    // Project this vector onto the XY plane (for 2D compatibility)
    this.projectToXY = function () {
        this.z = 0.0;
    }

    //------------------------------------
    // Get 2D projection for rendering
    this.getXYProjection = function () {
        return { x: this.x, y: this.y };
    }

} //---------------------------------------------------------------------------------
//---------------  END of class constructor ---------------------------------------
//---------------------------------------------------------------------------------