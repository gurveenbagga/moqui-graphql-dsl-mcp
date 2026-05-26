class DummyTests extends Specification {
    def setupSpec() {}

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build collection query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#CollectionGraphqlDsl")
                .parameters([
                        id: "test_id"
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($id: String!)")
        normalize(result.query).contains("collection(id: $id)")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
        normalize(result.query).contains("descriptionHtml")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }

    def "build products query using dsl connection helper"() {
        when:
        Map result = ec.service.sync()
                .name("build#ProductsGraphqlDsl")
                .parameters([
                        first: 10,
                        after: null
                ])
                .call()

        then:
        result.query
        result.variables
        normalize(result.query).contains("($first: Int!, $after: String)")
        normalize(result.query).contains("products(first: $first, after: $after)")
        normalize(result.query).contains("edges { node {")
        normalize(result.query).contains("id")
        normalize(result.query).contains("title")
    }
}
