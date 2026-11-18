const { asyncHandler,ok } = require('../../shared/utils/http');
const { suggestRoad } = require('./route-path.service');
exports.previewRoad = asyncHandler(async(req,res)=>ok(res,await suggestRoad(req.body.waypoints)));
