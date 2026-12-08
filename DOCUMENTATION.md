## Documentation

You can see below the API reference of this module.

### `ImageParser(source, options)` <sup><small><kbd>function</kbd></small></sup>

Creates a new instance of `ImageParser`.

#### Params
- **String|Buffer** `source`: The image path/url or the a `Buffer` object.
- **Object** `options`: An optional object, passed to the parsed images created by `resize` and `crop`.

#### Return
- **ImageParser** The `ImageParser` instance.

### `parse(cb)` <sup><small><kbd>function</kbd></small></sup>

Prepare the in-memory data (image pixels, buffers, size etc).

#### Params
- **Function** `cb`: The callback function.

### `width()` <sup><small><kbd>function</kbd></small></sup>

Returns the image width.

#### Return
- **Number** The image width.

### `height()` <sup><small><kbd>function</kbd></small></sup>

Returns the image height.

#### Return
- **Number** The image height.

### `getPixel(x, y)` <sup><small><kbd>function</kbd></small></sup>

Gets the pixel at given coordinates.

#### Params
- **Number** `x`: The `x` coordinate.
- **Number** `y`: The `y` coordinate.

#### Return
- **Pixel** The [`Pixel`](https://github.com/IonicaBizau/pixel-class) instance containing the pixel data.

### `pixels()` <sup><small><kbd>function</kbd></small></sup>

Gets the image pixels.

#### Return
- **Array** An array of [`Pixel`](https://github.com/IonicaBizau/pixel-class) objects containing the pixel information.

### `resize(width, height, cb)` <sup><small><kbd>function</kbd></small></sup>

Resizes the image.

#### Params
- **Number** `width`: The new image width.
- **Number** `height`: The new image height.
- **Function** `cb`: The callback function.

### `crop(width, height, x, y, cb)` <sup><small><kbd>function</kbd></small></sup>

Crops the image.

#### Params
- **Number** `width`: The crop width.
- **Number** `height`: The crop height.
- **Number** `x`: The X coordinate.
- **Number** `y`: The Y coordinate.
- **Function** `cb`: The callback function.

### `save(filePath, cb)` <sup><small><kbd>function</kbd></small></sup>

Saves the image to disk.

#### Params
- **String** `filePath`: The output file path.
- **Function** `cb`: The callback function.

