function publicFareSql(fare = 'f', route = 'r') {
  return `${fare}.is_current = 1 AND (
    (${route}.is_demo = 1 AND ${fare}.verification_status = 'demo')
    OR (${route}.is_demo = 0 AND ${fare}.fare_type <> 'requires_confirmation'
      AND ${fare}.verification_status = 'verified' AND ${fare}.verified_at <= CURDATE()
      AND ${fare}.effective_date <= CURDATE() AND NULLIF(TRIM(${fare}.source),'') IS NOT NULL)
  )`;
}

module.exports = { publicFareSql };
