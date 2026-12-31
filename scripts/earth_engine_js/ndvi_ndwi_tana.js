// WatershedOS: monthly Sentinel-2 NDVI and NDWI per zone, for the last 12 complete months.
// Output: one row per zone per month (zone-level aggregates), as a CSV in Google Drive.
//
// HOW TO USE: paste into the Earth Engine Code Editor and press Run. Check the numbers
// printed in the Console (see the "Checks" block), then start the export from the Tasks tab.

// ---- 1. Zones ---------------------------------------------------------------
// PLACEHOLDER: the HydroSHEDS level-7 sub-basin that contains this point. Level 7 is a fine
// subdivision (levels run from 1, coarse, to 12, detailed), so this is probably one small
// sub-basin and NOT the whole upper Tana basin. Replace it with your own zone polygons
// (an Earth Engine table asset) before using the numbers, and set ID_PROPERTY to match.
var ID_PROPERTY = 'HYBAS_ID';
var zones = ee.FeatureCollection('WWF/HydroSHEDS/v1/Basins/hybas_7')
  .filterBounds(ee.Geometry.Point([37.65, -0.35])); // longitude, latitude

// ---- 2. Time window: the last 12 complete months -----------------------------
var now = ee.Date(Date.now());
var thisMonth = ee.Date.fromYMD(now.get('year'), now.get('month'), 1);

// ---- 3. Sentinel-2 surface reflectance, cloud-masked pixel by pixel ----------
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(zones)
  .filterDate(thisMonth.advance(-12, 'month'), thisMonth)
  // Only drops very cloudy scenes. Clouds inside the scenes that stay are masked below.
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 60));

function maskAndIndex(img) {
  var scl = img.select('SCL'); // scene classification band
  // Keep vegetation (4), bare soil (5), water (6) and unclassified (7).
  // Drops no-data, saturated, dark, cloud shadow, cloud, cirrus and snow.
  var clear = scl.eq(4).or(scl.eq(5)).or(scl.eq(6)).or(scl.eq(7));
  var ndvi = img.normalizedDifference(['B8', 'B4']).rename('NDVI'); // (NIR - Red) / (NIR + Red)
  var ndwi = img.normalizedDifference(['B3', 'B8']).rename('NDWI'); // (Green - NIR) / (Green + NIR)
  return ndvi.addBands(ndwi).updateMask(clear);
}

// ---- 4. One row per zone per month -------------------------------------------
// A fully masked image, used for any month with no scenes so that month still gets a (blank) row.
var empty = ee.Image.constant([0, 0]).rename(['NDVI', 'NDWI']).selfMask();

var monthly = ee.FeatureCollection(ee.List.sequence(1, 12).map(function (i) {
  var start = thisMonth.advance(ee.Number(i).multiply(-1), 'month');
  var scenes = s2.filterDate(start, start.advance(1, 'month'));
  var n = scenes.size();
  var composite = ee.Image(ee.Algorithms.If(n.gt(0), scenes.map(maskAndIndex).median(), empty));

  // Average over each zone: a zone-level aggregate, not pixel values.
  var stats = composite.reduceRegions({
    collection: zones,
    reducer: ee.Reducer.mean(),
    scale: 30,
    tileScale: 4
  });

  return stats.map(function (f) {
    return ee.Feature(null, {
      zone: f.get(ID_PROPERTY),
      month: start.format('YYYY-MM'),
      ndvi_mean: f.get('NDVI'),
      ndwi_mean: f.get('NDWI'),
      n_scenes: n
    });
  });
})).flatten();

// ---- Checks (look at these in the Console before exporting) -------------------
print('Zones found (expect the number you intended):', zones.size());
print('Zone area, km2 (is this the area you meant?):', zones.geometry().area(100).divide(1e6));
print('Sentinel-2 scenes in the last 12 months:', s2.size());
print('Rows to export (zones x 12 months):', monthly.size());
print('First rows:', monthly.limit(6));

// ---- Export -------------------------------------------------------------------
Export.table.toDrive({
  collection: monthly,
  description: 'watershedos_zone_monthly_ndvi_ndwi',
  fileFormat: 'CSV',
  selectors: ['zone', 'month', 'ndvi_mean', 'ndwi_mean', 'n_scenes']
});
