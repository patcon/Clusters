"use strict";

//----------------------
// N-Dimensional Vector
//----------------------
function VectorND(dimensions) {
    this.dimensions = dimensions || 3;
    this.components = new Array(this.dimensions);

    // Initialize all components to zero
    for (let i = 0; i < this.dimensions; i++) {
        this.components[i] = 0.0;
    }

    //----------------------------------
    this.setComponents = function (...values) {
        for (let i = 0; i < Math.min(values.length, this.dimensions); i++) {
            this.components[i] = values[i];
        }
        // Fill remaining components with zero if fewer values provided
        for (let i = values.length; i < this.dimensions; i++) {
            this.components[i] = 0.0;
        }
    }

    //----------------------------------
    this.getComponent = function (index) {
        return (index >= 0 && index < this.dimensions) ? this.components[index] : 0.0;
    }

    //----------------------------------
    this.setComponent = function (index, value) {
        if (index >= 0 && index < this.dimensions) {
            this.components[index] = value;
        }
    }

    //--------------------------
    this.copyFrom = function (v) {
        let minDim = Math.min(this.dimensions, v.dimensions || v.components?.length || 3);
        for (let i = 0; i < minDim; i++) {
            this.components[i] = v.components ? v.components[i] :
                (i === 0 ? v.x : i === 1 ? v.y : i === 2 ? v.z : 0.0);
        }
        // Fill remaining with zeros
        for (let i = minDim; i < this.dimensions; i++) {
            this.components[i] = 0.0;
        }
    }

    //--------------------------------------
    this.addComponents = function (...values) {
        for (let i = 0; i < Math.min(values.length, this.dimensions); i++) {
            this.components[i] += values[i];
        }
    }

    //-----------------------
    this.set = function (v) {
        this.copyFrom(v);
    }

    //----------------------------------------
    this.setToDifference = function (v1, v2) {
        let minDim = Math.min(this.dimensions,
            Math.min(v1.dimensions || 3, v2.dimensions || 3));

        for (let i = 0; i < minDim; i++) {
            let comp1 = v1.components ? v1.components[i] :
                (i === 0 ? v1.x : i === 1 ? v1.y : i === 2 ? v1.z : 0.0);
            let comp2 = v2.components ? v2.components[i] :
                (i === 0 ? v2.x : i === 1 ? v2.y : i === 2 ? v2.z : 0.0);
            this.components[i] = comp1 - comp2;
        }

        // Fill remaining with zeros
        for (let i = minDim; i < this.dimensions; i++) {
            this.components[i] = 0.0;
        }
    }

    //-------------------------------------------------------------------------------------------
    this.normalize = function () {
        let magnitude = this.getMagnitude();

        if (magnitude > 0) {
            for (let i = 0; i < this.dimensions; i++) {
                this.components[i] /= magnitude;
            }
        } else {
            // Set to unit vector in first dimension
            this.clear();
            this.components[0] = 1.0;
        }
    }

    //------------------------
    this.add = function (v) {
        let minDim = Math.min(this.dimensions, v.dimensions || 3);
        for (let i = 0; i < minDim; i++) {
            let comp = v.components ? v.components[i] :
                (i === 0 ? v.x : i === 1 ? v.y : i === 2 ? v.z : 0.0);
            this.components[i] += comp;
        }
    }

    //---------------------------- 
    this.subtract = function (v) {
        let minDim = Math.min(this.dimensions, v.dimensions || 3);
        for (let i = 0; i < minDim; i++) {
            let comp = v.components ? v.components[i] :
                (i === 0 ? v.x : i === 1 ? v.y : i === 2 ? v.z : 0.0);
            this.components[i] -= comp;
        }
    }

    //-----------------------------------
    this.getMagnitude = function () {
        let sumSquares = 0.0;
        for (let i = 0; i < this.dimensions; i++) {
            sumSquares += this.components[i] * this.components[i];
        }
        return Math.sqrt(sumSquares);
    }

    //-----------------------------------
    this.getMagnitudeSquared = function () {
        let sumSquares = 0.0;
        for (let i = 0; i < this.dimensions; i++) {
            sumSquares += this.components[i] * this.components[i];
        }
        return sumSquares;
    }

    //-----------------------
    this.clear = function () {
        for (let i = 0; i < this.dimensions; i++) {
            this.components[i] = 0.0;
        }
    }

    //-------------------------
    this.scale = function (s) {
        for (let i = 0; i < this.dimensions; i++) {
            this.components[i] *= s;
        }
    }

    //----------------------------------------------
    this.addScaled = function (vectorToAdd, scale) {
        let minDim = Math.min(this.dimensions, vectorToAdd.dimensions || 3);
        for (let i = 0; i < minDim; i++) {
            let comp = vectorToAdd.components ? vectorToAdd.components[i] :
                (i === 0 ? vectorToAdd.x : i === 1 ? vectorToAdd.y : i === 2 ? vectorToAdd.z : 0.0);
            this.components[i] += comp * scale;
        }
    }

    //----------------------------------------------------------
    this.subtractScaled = function (vectorToSubtract, scale) {
        let minDim = Math.min(this.dimensions, vectorToSubtract.dimensions || 3);
        for (let i = 0; i < minDim; i++) {
            let comp = vectorToSubtract.components ? vectorToSubtract.components[i] :
                (i === 0 ? vectorToSubtract.x : i === 1 ? vectorToSubtract.y : i === 2 ? vectorToSubtract.z : 0.0);
            this.components[i] -= comp * scale;
        }
    }

    //--------------------------
    this.dotWith = function (v) {
        let result = 0.0;
        let minDim = Math.min(this.dimensions, v.dimensions || 3);
        for (let i = 0; i < minDim; i++) {
            let comp = v.components ? v.components[i] :
                (i === 0 ? v.x : i === 1 ? v.y : i === 2 ? v.z : 0.0);
            result += this.components[i] * comp;
        }
        return result;
    }

    //-----------------------------------------------------------
    this.setToRandomLocationInHypersphere = function (center, radius) {
        // Generate random point in n-dimensional unit hypersphere
        // Using the method of generating from normal distribution and normalizing

        // Generate random components from normal distribution
        for (let i = 0; i < this.dimensions; i++) {
            // Box-Muller transform for normal distribution
            let u1 = Math.random();
            let u2 = Math.random();
            this.components[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        }

        // Normalize to unit hypersphere
        this.normalize();

        // Scale by random radius with proper n-dimensional distribution
        let randomRadius = radius * Math.pow(Math.random(), 1.0 / this.dimensions);
        this.scale(randomRadius);

        // Translate to center position
        this.add(center);
    }

    //-----------------------------------------------
    this.getDistanceSquaredTo = function (position) {
        let sumSquares = 0.0;
        let minDim = Math.min(this.dimensions, position.dimensions || 3);

        for (let i = 0; i < minDim; i++) {
            let comp = position.components ? position.components[i] :
                (i === 0 ? position.x : i === 1 ? position.y : i === 2 ? position.z : 0.0);
            let diff = this.components[i] - comp;
            sumSquares += diff * diff;
        }

        return sumSquares;
    }

    //-----------------------------------------
    this.getDistanceTo = function (position) {
        return Math.sqrt(this.getDistanceSquaredTo(position));
    }

    //------------------------------------
    // Compatibility methods for 2D/3D systems
    //------------------------------------
    Object.defineProperty(this, 'x', {
        get: function () { return this.components[0] || 0.0; },
        set: function (value) { this.components[0] = value; }
    });

    Object.defineProperty(this, 'y', {
        get: function () { return this.components[1] || 0.0; },
        set: function (value) { if (this.dimensions > 1) this.components[1] = value; }
    });

    Object.defineProperty(this, 'z', {
        get: function () { return this.components[2] || 0.0; },
        set: function (value) { if (this.dimensions > 2) this.components[2] = value; }
    });

    //------------------------------------
    // Utility methods
    //------------------------------------
    this.toString = function () {
        return "VectorND(" + this.dimensions + "D): [" + this.components.join(", ") + "]";
    }

    this.toArray = function () {
        return [...this.components];
    }

    this.clone = function () {
        let clone = new VectorND(this.dimensions);
        clone.copyFrom(this);
        return clone;
    }

    //------------------------------------
    // Project to lower dimensions
    //------------------------------------
    this.projectTo2D = function () {
        return { x: this.components[0] || 0.0, y: this.components[1] || 0.0 };
    }

    this.projectTo3D = function () {
        return {
            x: this.components[0] || 0.0,
            y: this.components[1] || 0.0,
            z: this.components[2] || 0.0
        };
    }

    //------------------------------------
    // N-dimensional specific operations
    //------------------------------------
    this.getMaxComponent = function () {
        let max = this.components[0];
        for (let i = 1; i < this.dimensions; i++) {
            if (this.components[i] > max) {
                max = this.components[i];
            }
        }
        return max;
    }

    this.getMinComponent = function () {
        let min = this.components[0];
        for (let i = 1; i < this.dimensions; i++) {
            if (this.components[i] < min) {
                min = this.components[i];
            }
        }
        return min;
    }

    this.getMaxComponentIndex = function () {
        let maxIndex = 0;
        let max = this.components[0];
        for (let i = 1; i < this.dimensions; i++) {
            if (this.components[i] > max) {
                max = this.components[i];
                maxIndex = i;
            }
        }
        return maxIndex;
    }

} //---------------------------------------------------------------------------------
//---------------  END of class constructor ---------------------------------------
//---------------------------------------------------------------------------------

//------------------------------------
// Static factory methods
//------------------------------------
VectorND.create2D = function (x, y) {
    let v = new VectorND(2);
    v.setComponents(x || 0, y || 0);
    return v;
};

VectorND.create3D = function (x, y, z) {
    let v = new VectorND(3);
    v.setComponents(x || 0, y || 0, z || 0);
    return v;
};

VectorND.createND = function (dimensions, ...components) {
    let v = new VectorND(dimensions);
    v.setComponents(...components);
    return v;
};

//------------------------------------
// Utility functions for n-dimensional operations
//------------------------------------
VectorND.distance = function (v1, v2) {
    return v1.getDistanceTo(v2);
};

VectorND.dot = function (v1, v2) {
    return v1.dotWith(v2);
};

VectorND.lerp = function (v1, v2, t) {
    let result = new VectorND(Math.max(v1.dimensions, v2.dimensions));
    for (let i = 0; i < result.dimensions; i++) {
        let comp1 = v1.getComponent(i);
        let comp2 = v2.getComponent(i);
        result.setComponent(i, comp1 + (comp2 - comp1) * t);
    }
    return result;
};