
var app = angular.module('nurseryApp', ['ngRoute']);

// PAGE ROUTING
app.config(function($routeProvider) {
    $routeProvider
        .when('/catalog', {
            templateUrl: 'views/catalog.html',
            controller: 'CatalogController'
        })
        .when('/checkout', {
            templateUrl: 'views/checkout.html',
            controller: 'CheckoutController'
        })
        .when('/orders', {
            templateUrl: 'views/orders.html',
            controller: 'OrdersController'
        })
        .otherwise({
            redirectTo: '/catalog'
        });
});

// SHARED NURSERY SERVICE
app.factory('NurseryService', function($http) {

    var service = {};

    service.plants = [];
    service.cart = [];

    // Load plants from MySQL through PHP
    service.loadPlants = function() {
        return $http.get('api/plants.php').then(function(response) {
            service.plants.splice(
                0,
                service.plants.length,
                ...response.data
            );
            return service.plants;
        });
    };

    // Add plant to cart
    service.addToCart = function(plant) {

        if (plant.stock <= 0) {
            alert('This plant is out of stock.');
            return;
        }

        var existing = service.cart.find(function(item) {
            return item.id === plant.id;
        });

        if (existing) {
            if (existing.qty < plant.stock) {
                existing.qty++;
            } else {
                alert('Maximum available stock reached.');
            }
        } else {
            service.cart.push({
                id: plant.id,
                name: plant.name,
                price: plant.price,
                stock: plant.stock,
                qty: 1
            });
        }
    };

    // Change cart quantity
    service.changeQty = function(item, amount) {

        var newQty = item.qty + amount;

        if (newQty <= 0) {
            var index = service.cart.indexOf(item);
            if (index !== -1) {
                service.cart.splice(index, 1);
            }
        } else if (newQty <= item.stock) {
            item.qty = newQty;
        } else {
            alert('Available stock: ' + item.stock);
        }
    };

    // Calculate total
    service.total = function() {

        var sum = 0;

        service.cart.forEach(function(item) {
            sum += item.price * item.qty;
        });

        return sum;
    };

    // Place order in MySQL
    service.placeOrder = function(order) {

        var date = order.date;

        if (date instanceof Date) {
            var year = date.getFullYear();
            var month = String(date.getMonth() + 1).padStart(2, '0');
            var day = String(date.getDate()).padStart(2, '0');
            date = year + '-' + month + '-' + day;
        }

        var data = {
            customer_name: order.name,
            phone: order.phone,
            address: order.address,
            delivery_date: date,
            items: service.cart.map(function(item) {
                return {
                    plant_id: item.id,
                    quantity: item.qty
                };
            })
        };

        return $http.post('api/orders.php', data);
    };

    // Load saved orders from MySQL
    service.loadOrders = function() {
        return $http.get('api/orders.php');
    };

    // Update order status in MySQL
    service.updateStatus = function(id, status) {
        return $http.post('api/update_status.php', {
            id: id,
            status: status
        });
    };

    return service;
});

// CATALOG CONTROLLER
app.controller('CatalogController', function($scope, NurseryService) {

    $scope.plants = NurseryService.plants;

    $scope.addToCart = function(plant) {
        NurseryService.addToCart(plant);
    };

    NurseryService.loadPlants().catch(function() {
        alert('Unable to load plants. Check Apache and MySQL.');
    });
});

// CART CONTROLLER
app.controller('CartController', function($scope, NurseryService) {

    $scope.cart = NurseryService.cart;

    $scope.total = function() {
        return NurseryService.total();
    };

    $scope.changeQty = function(item, amount) {
        NurseryService.changeQty(item, amount);
    };
});

// CHECKOUT CONTROLLER
app.controller('CheckoutController', function(
    $scope, $location, NurseryService
) {

    $scope.order = {};
    $scope.cart = NurseryService.cart;

    $scope.total = function() {
        return NurseryService.total();
    };

    $scope.placeOrder = function() {

        if ($scope.cart.length === 0) {
            alert('Please add plants to your cart.');
            return;
        }

        NurseryService.placeOrder($scope.order)
            .then(function(response) {

                alert(
                    'Order placed successfully! Order ID: ' +
                    response.data.order_id
                );

                // Clear cart
                NurseryService.cart.splice(0);

                // Refresh plants and orders
                NurseryService.loadPlants();

                $scope.order = {};

                $location.path('/orders');

            })
            .catch(function(error) {

                var message = 'Unable to place order.';

                if (error.data && error.data.error) {
                    message = error.data.error;
                }

                alert(message);
            });
    };
});

// ORDERS CONTROLLER
app.controller('OrdersController', function($scope, NurseryService) {

    $scope.orders = [];

    function loadOrders() {
        NurseryService.loadOrders()
            .then(function(response) {
                $scope.orders = response.data;
            })
            .catch(function() {
                alert('Unable to load orders.');
            });
    }

    $scope.changeStatus = function(order) {

        NurseryService.updateStatus(order.id, order.status)
            .then(function() {
                alert('Order status updated successfully.');
            })
            .catch(function() {
                alert('Unable to update order status.');
                loadOrders();
            });
    };

    loadOrders();
});
