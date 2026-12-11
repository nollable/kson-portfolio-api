package nu.kson.portfolio.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final CorsProperties cors;
    private final ImageProperties images;

    public WebConfig(CorsProperties cors, ImageProperties images) {
        this.cors = cors;
        this.images = images;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(cors.allowedOrigins().toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "DELETE")
                .allowCredentials(true);
    }

    /** Serves the image folder under /api/images/**, so the same /api proxy works in Vite (dev) and nginx (prod). */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/api/images/**")
                .addResourceLocations(images.location())
                .setCacheControl(CacheControl.maxAge(images.cacheMaxAge()).cachePublic());
    }
}
