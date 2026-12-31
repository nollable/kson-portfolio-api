package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.GarageSpot;

import java.util.Map;

/** The slug of the motorcycle on each spot. Spots that are left out are empty. */
public record MotorcycleSpotsRequest(Map<GarageSpot, String> spots) {
}
