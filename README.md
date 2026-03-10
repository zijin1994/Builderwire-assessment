# Builderwire assessment

## Setup Instructions

1. Make sure docker is installed and running on your machine.
2. Clone the repository and navigate to the project directory.
3. Run the following command to build and start the containers:

   ```bash
   docker compose up -d --build
   // optionally, run `docker compose ps` to check the status of the containers
   ```

4. The application will be accessible at `http://localhost:3000`.

## Asumptions

1. Based on the provided API documentation, I assumed that a single order only references a single product.
2. Used a serial primary key for id fields in the database for simplicity. In a production environment, this might expose order details. UUIDs would be a better choice.
3. The docker compose file has dabase credentials hardcoded for simplicity. In a production environment, these should be stored securely using environment variables or a secrets manager.

## Design Decisions and Trade-offs

1. A single pg pool instance is used across the application to manage database connections efficiently. This allows for better performance and resource management.
2. A custom Error class is created to help with adding status codes and error messages to errors that users can see. Internal errors are logged to the console for debugging purposes. This avoids exposing senstiive information.
3. For handling order creation, I decided to value ACID compliance and data integrity over performance.
   Technically, I could have removed the explict locking and rely on UPDATE statements for row locking, but this might introduce race conditions, which I will explain in more detail tomorrow.

## Future Improvements

1. Adding unit and integration tests.
2. Adding authentication and authorization for better security.
3. Adding an frontend interface that also does client-side validation and error handling.
4. Adding more endpoints for managing products and orders, and potentially allowing for multiple products per order.
