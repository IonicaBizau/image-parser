"use strict";

const { Jimp, intToRGBA } = require("jimp")
    , gmTools = require("gm-tools")
    , CbBuffer = require("cb-buffer")
    , Err = require("err")
    , Pixel = require("pixel-class")
    , noop = require("noop6")
    ;

module.exports = class ImageParser {
    /**
     * ImageParser
     * Creates a new instance of `ImageParser`.
     *
     * @name ImageParser
     * @function
     * @param {String|Buffer} source The image path/url or the a `Buffer` object.
     * @param {Object} options An optional object, passed to the parsed images created by `resize` and `crop`.
     * @return {ImageParser} The `ImageParser` instance.
     */
    constructor (source, options) {
        this.source = source;
        this.options = options;
        this.parser = null;
        this.gm = false;
        this.jimp = false;
        this.img = null;
        this._parseBuffer = new CbBuffer();
    }

    /*!
     * _getSource
     * Downloads the image if the source is a url, otherwise it calls the
     * callback with the source.
     *
     * @name _getSource
     * @function
     * @param {Function} cb The callback function.
     */
    _getSource (cb) {
        let source = this.source;
        if (typeof source !== "string" || !/^https?:\/\//i.test(source)) {
            return cb(null, source);
        }
        fetch(source).then(res => {
            if (!res.ok) {
                throw new Err(`Failed to download the image (status code: ${res.status}).`, "IMAGE_DOWNLOAD_FAILED");
            }
            return res.arrayBuffer();
        }).then(data => cb(null, Buffer.from(data)), cb);
    }

    /**
     * parse
     * Prepare the in-memory data (image pixels, buffers, size etc).
     *
     * @name parse
     * @function
     * @param {Function} cb The callback function.
     */
    parse (cb) {
        if (this._parseBuffer.check(cb)) { return; }
        this._getSource((err, source) => {
            if (err) { return this._parseBuffer.done(err); }
            Jimp.read(source).then(img => {
                this.img = img;
                this[this.parser = "jimp"] = true;
                this._parseBuffer.done(null, this, img);
            }, jimpErr => {
                // Fallback to GraphicsMagick (for the formats not supported by Jimp)
                let img = null;
                try {
                    img = gmTools(source);
                } catch (e) {
                    return this._parseBuffer.done(jimpErr);
                }
                img.parse((err, data) => {
                    if (err) {
                        return this._parseBuffer.done(new Err("Failed to parse the image.", "IMAGE_PARSE_FAILED", {
                            jimpError: jimpErr
                          , gmError: err
                        }));
                    }
                    this.img = img;
                    this._imgBuffer = data[0];
                    this[this.parser = "gm"] = true;
                    this._parseBuffer.done(null, this, data);
                });
            });
        });
    }

    /*!
     * _checkParsed
     * This method throws an error if the image was *not* parsed.
     *
     * @name _checkParsed
     * @function
     */
    _checkParsed () {
        if (!this.img) {
            throw new Err("Parse the image first by using the parse method.", "IMAGE_NOT_PARSED");
        }
    }

    /**
     * width
     * Returns the image width.
     *
     * @name width
     * @function
     * @returns {Number} The image width.
     */
    width () {
        this._checkParsed();
        return this.gm ? this.img.width() : this.img.width;
    }

    /**
     * height
     * Returns the image height.
     *
     * @name height
     * @function
     * @returns {Number} The image height.
     */
    height () {
        this._checkParsed();
        return this.gm ? this.img.height() : this.img.height;
    }

    /**
     * getPixel
     * Gets the pixel at given coordinates.
     *
     * @name getPixel
     * @function
     * @param {Number} x The `x` coordinate.
     * @param {Number} y The `y` coordinate.
     * @returns {Pixel} The [`Pixel`](https://github.com/IonicaBizau/pixel-class) instance containing the pixel data.
     */
    getPixel (x, y) {
        this._checkParsed();
        if (this.gm) {
            return new Pixel(this.img.getPixel(x, y, this._imgBuffer));
        }
        let px = intToRGBA(this.img.getPixelColor(x, y));
        return new Pixel(px.r, px.g, px.b, px.a / 255);
    }

    /**
     * pixels
     * Gets the image pixels.
     *
     * @name pixels
     * @function
     * @returns {Array} An array of [`Pixel`](https://github.com/IonicaBizau/pixel-class) objects containing the pixel information.
     */
    pixels () {
        this._checkParsed();
        let pixels = [];

        let size = {
            height: this.height()
          , width: this.width()
        };

        for (let y = 0; y < size.height; ++y) {
            for (let x = 0; x < size.width; ++x) {
                pixels.push(this.getPixel(x, y));
            }
        }

        return pixels;
    }

    /**
     * resize
     * Resizes the image.
     *
     * @name resize
     * @function
     * @param {Number} width The new image width.
     * @param {Number} height The new image height.
     * @param {Function} cb The callback function.
     */
    resize (width, height, cb) {
        this._checkParsed();
        if (this.gm) {
            this.img.gm.resize(width, height, "!");
            this.img.gm.toBuffer("PNG", (err, data) => {
                let resized = new ImageParser(data, this.options);
                resized.parse(err => cb(err, resized));
            });
        } else {
            this._fromJimp(this.img.clone().resize({ w: width, h: height }), cb);
        }
    }

    /**
     * crop
     * Crops the image.
     *
     * @name crop
     * @function
     * @param {Number} width The crop width.
     * @param {Number} height The crop height.
     * @param {Number} x The X coordinate.
     * @param {Number} y The Y coordinate.
     * @param {Function} cb The callback function.
     */
    crop (width, height, x, y, cb) {
        this._checkParsed();
        if (this.gm) {
            this.img.gm.crop(width, height, x, y);
            this.img.gm.toBuffer("PNG", (err, data) => {
                let resized = new ImageParser(data, this.options);
                resized.parse(err => cb(err, resized));
            });
        } else {
            this._fromJimp(this.img.clone().crop({ x: x, y: y, w: width, h: height }), cb);
        }
    }

    /**
     * save
     * Saves the image to disk.
     *
     * @name save
     * @function
     * @param {String} filePath The output file path.
     * @param {Function} cb The callback function.
     */
    save (filePath, cb) {
        cb = cb || noop;
        this._checkParsed();
        if (this.gm) {
            this.img.gm.write(filePath, cb);
        } else {
            this.img.write(filePath).then(() => cb(null), cb);
        }
    }

    /*!
     * _fromJimp
     * Creates a new parsed `ImageParser` instance from a Jimp image.
     *
     * @name _fromJimp
     * @function
     * @param {Jimp} img The Jimp image.
     * @param {Function} cb The callback function.
     */
    _fromJimp (img, cb) {
        img.getBuffer("image/png").then(data => {
            let parsed = new ImageParser(data, this.options);
            parsed.parse(err => cb(err, parsed));
        }, cb);
    }
};
