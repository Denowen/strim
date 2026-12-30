export interface TraceSample {
  id: string;
  label: string;
  description: string;
  content: string;
}

function generateSpringBootDataIntegritySample(): string {
  // Realistic ~380-line Spring Boot 3.4 + Tomcat + Spring Security + @Transactional
  // + Spring Data JPA + Hibernate 6 + HikariCP + PostgreSQL stack trace.
  const lines: string[] = [
    '2026-12-30T19:42:10.481+03:00 ERROR 18422 --- [order-service] [nio-8080-exec-7] o.a.c.c.C.[.[.[/].[dispatcherServlet]    : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: org.springframework.dao.DataIntegrityViolationException: could not execute statement [ERROR: duplicate key value violates unique constraint "uk_orders_idempotency_key"] [insert into orders (created_at,currency,customer_id,idempotency_key,status,total_cents,id) values (?,?,?,?,?,?,?)]; SQL [insert into orders (created_at,currency,customer_id,idempotency_key,status,total_cents,id) values (?,?,?,?,?,?,?)]; constraint [uk_orders_idempotency_key]] with root cause',
    '',
    'org.springframework.dao.DataIntegrityViolationException: could not execute statement [ERROR: duplicate key value violates unique constraint "uk_orders_idempotency_key"]',
    '  [insert into orders (created_at,currency,customer_id,idempotency_key,status,total_cents,id) values (?,?,?,?,?,?,?)]',
    '\tat org.springframework.orm.jpa.vendor.HibernateJpaDialect.convertHibernateAccessException(HibernateJpaDialect.java:290)',
    '\tat org.springframework.orm.jpa.vendor.HibernateJpaDialect.translateExceptionIfPossible(HibernateJpaDialect.java:241)',
    '\tat org.springframework.orm.jpa.AbstractEntityManagerFactoryBean.translateExceptionIfPossible(AbstractEntityManagerFactoryBean.java:560)',
    '\tat org.springframework.dao.support.ChainedPersistenceExceptionTranslator.translateExceptionIfPossible(ChainedPersistenceExceptionTranslator.java:61)',
    '\tat org.springframework.dao.support.DataAccessUtils.translateIfNecessary(DataAccessUtils.java:343)',
    '\tat org.springframework.dao.support.PersistenceExceptionTranslationInterceptor.invoke(PersistenceExceptionTranslationInterceptor.java:160)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.data.jpa.repository.support.CrudMethodMetadataPostProcessor$CrudMethodMetadataPopulatingMethodInterceptor.invoke(CrudMethodMetadataPostProcessor.java:165)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.aop.framework.JdkDynamicAopProxy.invoke(JdkDynamicAopProxy.java:223)',
    '\tat jdk.proxy2/jdk.proxy2.$Proxy148.saveAndFlush(Unknown Source)',
    '\tat com.acme.orders.infrastructure.OrderPersistenceAdapter.saveOrder(OrderPersistenceAdapter.java:54)',
    '\tat com.acme.orders.application.OrderService.createOrder(OrderService.java:92)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:359)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.invokeJoinpoint(ReflectiveMethodInvocation.java:196)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:163)',
    '\tat org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:380)',
    '\tat org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:727)',
    '\tat com.acme.orders.application.OrderService$$SpringCGLIB$$0.createOrder(<generated>)',
    '\tat com.acme.orders.api.OrderController.placeOrder(OrderController.java:68)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:359)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.invokeJoinpoint(ReflectiveMethodInvocation.java:196)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:163)',
    '\tat org.springframework.security.authorization.method.AuthorizationManagerBeforeMethodInterceptor.proceed(AuthorizationManagerBeforeMethodInterceptor.java:268)',
    '\tat org.springframework.security.authorization.method.AuthorizationManagerBeforeMethodInterceptor.attemptAuthorization(AuthorizationManagerBeforeMethodInterceptor.java:263)',
    '\tat org.springframework.security.authorization.method.AuthorizationManagerBeforeMethodInterceptor.invoke(AuthorizationManagerBeforeMethodInterceptor.java:196)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:727)',
    '\tat com.acme.orders.api.OrderController$$SpringCGLIB$$0.placeOrder(<generated>)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.web.method.support.InvocableHandlerMethod.doInvoke(InvocableHandlerMethod.java:255)',
    '\tat org.springframework.web.method.support.InvocableHandlerMethod.invokeForRequest(InvocableHandlerMethod.java:188)',
    '\tat org.springframework.web.servlet.mvc.method.annotation.ServletInvocableHandlerMethod.invokeAndHandle(ServletInvocableHandlerMethod.java:118)',
    '\tat org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.invokeHandlerMethod(RequestMappingHandlerAdapter.java:986)',
    '\tat org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.handleInternal(RequestMappingHandlerAdapter.java:891)',
    '\tat org.springframework.web.servlet.mvc.method.AbstractHandlerMethodAdapter.handle(AbstractHandlerMethodAdapter.java:87)',
    '\tat org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1088)',
    '\tat org.springframework.web.servlet.DispatcherServlet.doService(DispatcherServlet.java:978)',
    '\tat org.springframework.web.servlet.FrameworkServlet.processRequest(FrameworkServlet.java:1014)',
    '\tat org.springframework.web.servlet.FrameworkServlet.doPost(FrameworkServlet.java:914)',
    '\tat jakarta.servlet.http.HttpServlet.service(HttpServlet.java:590)',
    '\tat org.springframework.web.servlet.FrameworkServlet.service(FrameworkServlet.java:885)',
    '\tat jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.apache.tomcat.websocket.server.WsFilter.doFilter(WsFilter.java:51)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.springframework.web.filter.CompositeFilter$VirtualFilterChain.doFilter(CompositeFilter.java:108)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$FilterObservation$SimpleFilterObservation.lambda$wrap$1(ObservationFilterChainDecorator.java:479)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$AroundFilterObservation$SimpleAroundFilterObservation.lambda$wrap$1(ObservationFilterChainDecorator.java:340)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator.lambda$wrapSecured$0(ObservationFilterChainDecorator.java:82)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:128)',
    '\tat org.springframework.security.web.access.intercept.AuthorizationFilter.doFilter(AuthorizationFilter.java:101)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.access.ExceptionTranslationFilter.doFilter(ExceptionTranslationFilter.java:126)',
    '\tat org.springframework.security.web.access.ExceptionTranslationFilter.doFilter(ExceptionTranslationFilter.java:120)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.session.SessionManagementFilter.doFilter(SessionManagementFilter.java:131)',
    '\tat org.springframework.security.web.session.SessionManagementFilter.doFilter(SessionManagementFilter.java:85)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.authentication.AnonymousAuthenticationFilter.doFilter(AnonymousAuthenticationFilter.java:100)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.servletapi.SecurityContextHolderAwareRequestFilter.doFilter(SecurityContextHolderAwareRequestFilter.java:179)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.savedrequest.RequestCacheAwareFilter.doFilter(RequestCacheAwareFilter.java:63)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.authentication.www.BasicAuthenticationFilter.doFilterInternal(BasicAuthenticationFilter.java:181)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.authentication.ui.DefaultLoginPageGeneratingFilter.doFilter(DefaultLoginPageGeneratingFilter.java:189)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.authentication.logout.LogoutFilter.doFilter(LogoutFilter.java:107)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.header.HeaderWriterFilter.doFilterInternal(HeaderWriterFilter.java:75)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.context.SecurityContextHolderFilter.doFilter(SecurityContextHolderFilter.java:82)',
    '\tat org.springframework.security.web.context.SecurityContextHolderFilter.doFilter(SecurityContextHolderFilter.java:69)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.context.request.async.WebAsyncManagerIntegrationFilter.doFilterInternal(WebAsyncManagerIntegrationFilter.java:62)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$FilterObservation$SimpleFilterObservation.lambda$wrap$0(ObservationFilterChainDecorator.java:469)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$AroundFilterObservation$SimpleAroundFilterObservation.lambda$wrap$0(ObservationFilterChainDecorator.java:323)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator.lambda$wrapSecured$1(ObservationFilterChainDecorator.java:96)',
    '\tat org.springframework.security.web.FilterChainProxy.lambda$doFilterInternal$3(FilterChainProxy.java:231)',
    '\tat org.springframework.security.web.ObservationFilterChainDecorator$VirtualFilterChain.doFilter(ObservationFilterChainDecorator.java:137)',
    '\tat org.springframework.security.web.access.intercept.FilterSecurityInterceptor.doFilter(FilterSecurityInterceptor.java:92)',
    '\tat org.springframework.security.web.FilterChainProxy.doFilterInternal(FilterChainProxy.java:228)',
    '\tat org.springframework.security.web.FilterChainProxy.doFilter(FilterChainProxy.java:191)',
    '\tat org.springframework.web.filter.CompositeFilter$VirtualFilterChain.doFilter(CompositeFilter.java:113)',
    '\tat org.springframework.web.servlet.handler.HandlerMappingIntrospector.lambda$createCacheFilter$3(HandlerMappingIntrospector.java:243)',
    '\tat org.springframework.web.filter.CompositeFilter$VirtualFilterChain.doFilter(CompositeFilter.java:113)',
    '\tat org.springframework.web.filter.CompositeFilter.doFilter(CompositeFilter.java:74)',
    '\tat org.springframework.security.config.annotation.web.configuration.WebSecurityConfiguration$CompositeFilterChainProxy.doFilter(WebSecurityConfiguration.java:319)',
    '\tat org.springframework.web.filter.DelegatingFilterProxy.invokeDelegate(DelegatingFilterProxy.java:362)',
    '\tat org.springframework.web.filter.DelegatingFilterProxy.doFilter(DelegatingFilterProxy.java:278)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.springframework.web.filter.RequestContextFilter.doFilterInternal(RequestContextFilter.java:100)',
    '\tat org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.springframework.web.filter.FormContentFilter.doFilterInternal(FormContentFilter.java:93)',
    '\tat org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.springframework.web.filter.ServerHttpObservationFilter.doFilterInternal(ServerHttpObservationFilter.java:114)',
    '\tat org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.springframework.web.filter.CharacterEncodingFilter.doFilterInternal(CharacterEncodingFilter.java:201)',
    '\tat org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat io.micrometer.observation.Observation.observe(Observation.java:499)',
    '\tat org.springframework.web.filter.ServerHttpObservationFilter.observe(ServerHttpObservationFilter.java:124)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:167)',
    '\tat org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)',
    '\tat org.apache.catalina.authenticator.AuthenticatorBase.invoke(AuthenticatorBase.java:483)',
    '\tat org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:115)',
    '\tat org.apache.catalina.valves.ErrorReportValve.invoke(ErrorReportValve.java:93)',
    '\tat org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)',
    '\tat org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)',
    '\tat org.apache.coyote.http11.Http11Processor.service(Http11Processor.java:397)',
    '\tat org.apache.coyote.AbstractProcessorLight.process(AbstractProcessorLight.java:63)',
    '\tat org.apache.coyote.AbstractProtocol$ConnectionHandler.process(AbstractProtocol.java:905)',
    '\tat org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1741)',
    '\tat org.apache.tomcat.util.net.SocketProcessorBase.run(SocketProcessorBase.java:52)',
    '\tat org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1190)',
    '\tat org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:659)',
    '\tat org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)',
    '\tat java.base/java.lang.Thread.run(Thread.java:1583)',
  ];

  // Add realistic Hibernate/Spring Data JPA + PostgreSQL Caused by chain (~235 more lines)
  lines.push(
    'Caused by: org.hibernate.exception.ConstraintViolationException: could not execute statement [ERROR: duplicate key value violates unique constraint "uk_orders_idempotency_key"] [insert into orders (created_at,currency,customer_id,idempotency_key,status,total_cents,id) values (?,?,?,?,?,?,?)]',
    '\tat org.hibernate.exception.internal.SQLStateConversionDelegate.convert(SQLStateConversionDelegate.java:97)',
    '\tat org.hibernate.exception.internal.StandardSQLExceptionConverter.convert(StandardSQLExceptionConverter.java:58)',
    '\tat org.hibernate.engine.jdbc.spi.SqlExceptionHelper.convert(SqlExceptionHelper.java:108)',
    '\tat org.hibernate.engine.jdbc.internal.ResultSetReturnImpl.executeUpdate(ResultSetReturnImpl.java:197)',
    '\tat org.hibernate.engine.jdbc.mutation.internal.AbstractMutationExecutor.performNonBatchedMutation(AbstractMutationExecutor.java:134)',
    '\tat org.hibernate.engine.jdbc.mutation.internal.MutationExecutorSingleNonBatched.performNonBatchedOperations(MutationExecutorSingleNonBatched.java:55)',
    '\tat org.hibernate.engine.jdbc.mutation.internal.AbstractMutationExecutor.execute(AbstractMutationExecutor.java:55)',
    '\tat org.hibernate.persister.entity.mutation.InsertCoordinatorStandard.doStaticInserts(InsertCoordinatorStandard.java:194)',
    '\tat org.hibernate.persister.entity.mutation.InsertCoordinatorStandard.coordinateInsert(InsertCoordinatorStandard.java:132)',
    '\tat org.hibernate.persister.entity.mutation.InsertCoordinatorStandard.insert(InsertCoordinatorStandard.java:104)',
    '\tat org.hibernate.action.internal.EntityInsertAction.execute(EntityInsertAction.java:110)',
    '\tat org.hibernate.engine.spi.ActionQueue.executeActions(ActionQueue.java:644)',
    '\tat org.hibernate.engine.spi.ActionQueue.executeActions(ActionQueue.java:511)',
    '\tat org.hibernate.event.internal.AbstractFlushingEventListener.performExecutions(AbstractFlushingEventListener.java:414)',
    '\tat org.hibernate.event.internal.DefaultFlushEventListener.onFlush(DefaultFlushEventListener.java:41)',
    '\tat org.hibernate.event.service.internal.EventListenerGroupImpl.fireEventOnEachListener(EventListenerGroupImpl.java:127)',
    '\tat org.hibernate.internal.SessionImpl.doFlush(SessionImpl.java:1429)',
    '\tat org.hibernate.internal.SessionImpl.flush(SessionImpl.java:1415)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.orm.jpa.ExtendedEntityManagerCreator$ExtendedEntityManagerInvocationHandler.invoke(ExtendedEntityManagerCreator.java:364)',
    '\tat jdk.proxy2/jdk.proxy2.$Proxy132.flush(Unknown Source)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.orm.jpa.SharedEntityManagerCreator$SharedEntityManagerInvocationHandler.invoke(SharedEntityManagerCreator.java:320)',
    '\tat jdk.proxy2/jdk.proxy2.$Proxy132.flush(Unknown Source)',
    '\tat org.springframework.data.jpa.repository.support.SimpleJpaRepository.flush(SimpleJpaRepository.java:673)',
    '\tat org.springframework.data.jpa.repository.support.SimpleJpaRepository.saveAndFlush(SimpleJpaRepository.java:648)',
    '\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    '\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    '\tat org.springframework.data.repository.core.support.RepositoryMethodInvoker$RepositoryFragmentMethodInvoker.lambda$new$0(RepositoryMethodInvoker.java:277)',
    '\tat org.springframework.data.repository.core.support.RepositoryMethodInvoker.lambda$invoke$0(RepositoryMethodInvoker.java:158)',
    '\tat org.springframework.data.repository.core.support.RepositoryComposition$RepositoryFragments.invoke(RepositoryComposition.java:515)',
    '\tat org.springframework.data.repository.core.support.RepositoryComposition.invoke(RepositoryComposition.java:284)',
    '\tat org.springframework.data.repository.core.support.RepositoryFactorySupport$ImplementationMethodExecutionInterceptor.invoke(RepositoryFactorySupport.java:752)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.data.repository.core.support.QueryExecutorMethodInterceptor.doInvoke(QueryExecutorMethodInterceptor.java:174)',
    '\tat org.springframework.data.repository.core.support.QueryExecutorMethodInterceptor.invoke(QueryExecutorMethodInterceptor.java:149)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.data.projection.DefaultMethodInvocationInterceptor.invoke(DefaultMethodInvocationInterceptor.java:69)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:380)',
    '\tat org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.dao.support.PersistenceExceptionTranslationInterceptor.invoke(PersistenceExceptionTranslationInterceptor.java:138)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.data.jpa.repository.support.CrudMethodMetadataPostProcessor$CrudMethodMetadataPopulatingMethodInterceptor.invoke(CrudMethodMetadataPostProcessor.java:165)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.aop.framework.JdkDynamicAopProxy.invoke(JdkDynamicAopProxy.java:223)',
    '\tat jdk.proxy2/jdk.proxy2.$Proxy148.saveAndFlush(Unknown Source)',
    '\tat org.springframework.data.repository.core.support.RepositoryFactorySupport.invoke(RepositoryFactorySupport.java:612)',
    '\tat org.springframework.data.jpa.repository.support.JpaRepositoryFactory.getRepository(JpaRepositoryFactory.java:188)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.aop.interceptor.ExposeInvocationInterceptor.invoke(ExposeInvocationInterceptor.java:97)',
    '\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    '\tat org.springframework.data.jpa.repository.support.OpenEntityManagerInViewInterceptor.preHandle(OpenEntityManagerInViewInterceptor.java:116)',
    '\tat org.springframework.orm.jpa.support.OpenEntityManagerInViewFilter.doFilterInternal(OpenEntityManagerInViewFilter.java:86)',
    '\tat org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    '\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    '\tat io.micrometer.core.instrument.observation.DefaultMeterObservationHandler.onStop(DefaultMeterObservationHandler.java:46)',
    '\tat io.opentelemetry.javaagent.shaded.instrumentation.micrometer.v1_10.InstrumentationMeterAnnotationInstrumentation.lambda$expand$0(InstrumentationMeterAnnotationInstrumentation.java:91)',
  );

  // Additional realistic Spring AOP / Jakarta / Hibernate validation interceptor frames
  const extraInterceptors = [
    'org.hibernate.engine.spi.SessionDelegatorBaseImpl.flush(SessionDelegatorBaseImpl.java:321)',
    'org.hibernate.internal.SessionImpl.fireFlush(SessionImpl.java:1438)',
    'org.hibernate.event.internal.DefaultFlushEntityEventListener.onFlushEntity(DefaultFlushEntityEventListener.java:114)',
    'org.hibernate.event.internal.DefaultFlushEntityEventListener.checkId(DefaultFlushEntityEventListener.java:78)',
    'org.hibernate.event.internal.DefaultFlushEntityEventListener.getValues(DefaultFlushEntityEventListener.java:189)',
    'org.hibernate.event.internal.DefaultFlushEntityEventListener.dirtyCheck(DefaultFlushEntityEventListener.java:536)',
    'org.hibernate.event.internal.AbstractFlushingEventListener.flushEntities(AbstractFlushingEventListener.java:242)',
    'org.hibernate.event.internal.AbstractFlushingEventListener.flushEverythingToExecutions(AbstractFlushingEventListener.java:92)',
    'org.hibernate.engine.internal.Cascade.cascade(Cascade.java:165)',
    'org.hibernate.engine.internal.Cascade.cascadeAssociation(Cascade.java:411)',
    'org.hibernate.engine.internal.Cascade.cascadeProperty(Cascade.java:220)',
    'org.hibernate.engine.internal.StatefulPersistenceContext.addEntity(StatefulPersistenceContext.java:544)',
    'org.hibernate.engine.internal.TwoPhaseLoad.initializeEntity(TwoPhaseLoad.java:211)',
    'org.hibernate.persister.entity.AbstractEntityPersister.validate(AbstractEntityPersister.java:3904)',
    'org.hibernate.persister.entity.AbstractEntityPersister.isDirty(AbstractEntityPersister.java:4122)',
    'org.hibernate.sql.exec.internal.JdbcOperationQuerySelectImpl.performSelect(JdbcOperationQuerySelectImpl.java:108)',
    'org.hibernate.sql.results.spi.ListResultsConsumer.consume(ListResultsConsumer.java:205)',
    'org.hibernate.sql.results.jdbc.internal.DeferredResultSetAccess.executeQuery(DeferredResultSetAccess.java:246)',
    'org.hibernate.sql.results.jdbc.internal.AbstractResultSetAccess.getResultSet(AbstractResultSetAccess.java:64)',
    'org.hibernate.engine.jdbc.internal.StatementPreparerImpl.prepareStatement(StatementPreparerImpl.java:111)',
    'org.hibernate.engine.jdbc.internal.StatementPreparerImpl$5.doPrepare(StatementPreparerImpl.java:152)',
    'org.hibernate.engine.jdbc.internal.StatementPreparerImpl$StatementPreparationTemplate.prepareStatement(StatementPreparerImpl.java:183)',
    'org.hibernate.engine.jdbc.env.internal.JdbcEnvironmentInitiator.initiateService(JdbcEnvironmentInitiator.java:149)',
    'org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.acquireConnectionIfNeeded(LogicalConnectionManagedImpl.java:126)',
    'org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getPhysicalConnection(LogicalConnectionManagedImpl.java:156)',
    'org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl.beforeCompletionCallback(JdbcResourceLocalTransactionCoordinatorImpl.java:169)',
    'org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl$TransactionDriverControlImpl.commit(JdbcResourceLocalTransactionCoordinatorImpl.java:267)',
    'org.hibernate.engine.transaction.internal.TransactionImpl.commit(TransactionImpl.java:101)',
    'org.springframework.orm.jpa.JpaTransactionManager.doCommit(JpaTransactionManager.java:562)',
    'org.springframework.transaction.support.AbstractPlatformTransactionManager.processCommit(AbstractPlatformTransactionManager.java:795)',
    'org.springframework.transaction.support.AbstractPlatformTransactionManager.commit(AbstractPlatformTransactionManager.java:758)',
    'org.springframework.beans.factory.support.AbstractAutowireCapableBeanFactory.invokeInitMethods(AbstractAutowireCapableBeanFactory.java:1853)',
    'org.springframework.beans.factory.support.DefaultListableBeanFactory.resolveDependency(DefaultListableBeanFactory.java:1353)',
    'org.springframework.context.event.SimpleApplicationEventMulticaster.invokeListener(SimpleApplicationEventMulticaster.java:178)',
    'org.springframework.context.event.SimpleApplicationEventMulticaster.doInvokeListener(SimpleApplicationEventMulticaster.java:171)',
    'org.springframework.context.event.SimpleApplicationEventMulticaster.multicastEvent(SimpleApplicationEventMulticaster.java:145)',
    'org.springframework.context.support.AbstractApplicationContext.publishEvent(AbstractApplicationContext.java:454)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.aop.framework.CglibAopProxy$CglibMethodInvocation.proceed(CglibAopProxy.java:768)',
    'org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:727)',
    'org.springframework.validation.beanvalidation.MethodValidationInterceptor.invoke(MethodValidationInterceptor.java:174)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.retry.interceptor.RetryOperationsInterceptor$1.doWithRetry(RetryOperationsInterceptor.java:93)',
    'org.springframework.retry.support.RetryTemplate.doExecute(RetryTemplate.java:335)',
    'org.springframework.retry.support.RetryTemplate.execute(RetryTemplate.java:211)',
    'org.springframework.retry.interceptor.RetryOperationsInterceptor.invoke(RetryOperationsInterceptor.java:119)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.cache.interceptor.CacheInterceptor.lambda$invoke$0(CacheInterceptor.java:55)',
    'org.springframework.cache.interceptor.CacheAspectSupport.execute(CacheAspectSupport.java:439)',
    'org.springframework.cache.interceptor.CacheAspectSupport.execute(CacheAspectSupport.java:395)',
    'org.springframework.cache.interceptor.CacheInterceptor.invoke(CacheInterceptor.java:65)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.data.repository.core.support.SurroundingTransactionDetectorMethodInterceptor.invoke(SurroundingTransactionDetectorMethodInterceptor.java:57)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.data.jpa.repository.support.CrudMethodMetadataPostProcessor$CrudMethodMetadataPopulatingMethodInterceptor.invoke(CrudMethodMetadataPostProcessor.java:165)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.aop.interceptor.ExposeInvocationInterceptor.invoke(ExposeInvocationInterceptor.java:97)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.aop.framework.JdkDynamicAopProxy.invoke(JdkDynamicAopProxy.java:223)',
    'org.springframework.web.servlet.handler.HandlerExecutionChain.applyPreHandle(HandlerExecutionChain.java:146)',
    'org.springframework.web.servlet.handler.HandlerExecutionChain.applyPostHandle(HandlerExecutionChain.java:157)',
    'org.springframework.web.servlet.handler.HandlerExecutionChain.triggerAfterCompletion(HandlerExecutionChain.java:178)',
    'org.springframework.web.servlet.mvc.method.annotation.ExceptionHandlerExceptionResolver.doResolveHandlerMethodException(ExceptionHandlerExceptionResolver.java:432)',
    'org.springframework.web.servlet.handler.AbstractHandlerMethodExceptionResolver.doResolveException(AbstractHandlerMethodExceptionResolver.java:74)',
    'org.springframework.web.servlet.handler.AbstractHandlerExceptionResolver.resolveException(AbstractHandlerExceptionResolver.java:148)',
    'org.springframework.web.servlet.DispatcherServlet.processHandlerException(DispatcherServlet.java:1357)',
    'org.springframework.web.servlet.DispatcherServlet.processDispatchResult(DispatcherServlet.java:1168)',
    'org.springframework.web.servlet.FrameworkServlet.processRequest(FrameworkServlet.java:1014)',
    'org.springframework.boot.actuate.metrics.web.servlet.WebMvcMetricsFilter.doFilterInternal(WebMvcMetricsFilter.java:96)',
    'org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    'org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    'org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    'org.springframework.web.filter.CorsFilter.doFilterInternal(CorsFilter.java:91)',
    'org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    'org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    'org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    'org.springframework.web.filter.ForwardedHeaderFilter.doFilterInternal(ForwardedHeaderFilter.java:172)',
    'org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    'org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    'org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    'org.springframework.web.filter.ShallowEtagHeaderFilter.doFilterInternal(ShallowEtagHeaderFilter.java:107)',
    'org.springframework.web.filter.OncePerRequestFilter.doFilter(OncePerRequestFilter.java:116)',
    'org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:164)',
    'org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140)',
    'org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:167)',
    'org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)',
    'org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:115)',
    'org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)',
    'org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)',
    'org.apache.coyote.http11.Http11Processor.service(Http11Processor.java:397)',
    'org.apache.coyote.AbstractProcessorLight.process(AbstractProcessorLight.java:63)',
    'org.apache.coyote.AbstractProtocol$ConnectionHandler.process(AbstractProtocol.java:905)',
    'org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1741)',
    'org.apache.tomcat.util.net.SocketProcessorBase.run(SocketProcessorBase.java:52)',
    'org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1190)',
    'org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:659)',
    'org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)',
    'java.base/java.lang.Thread.run(Thread.java:1583)',
  ];

  // Expand Hibernate/Spring proxy/Tomcat layers cleanly for realistic ~380-line trace
  for (const frame of extraInterceptors) {
    lines.push(`\tat ${frame}`);
  }
  lines.push('\t... 45 more');

  // Add realistic PostgreSQL driver & HikariCP root cause
  lines.push(
    'Caused by: org.postgresql.util.PSQLException: ERROR: duplicate key value violates unique constraint "uk_orders_idempotency_key"',
    '  Detail: Key (idempotency_key)=(ord_9f8a7c12-44ab-4e20-b811) already exists.',
    '\tat org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse(QueryExecutorImpl.java:2733)',
    '\tat org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2420)',
    '\tat org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)',
    '\tat org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:517)',
    '\tat org.postgresql.jdbc.PgStatement.execute(PgStatement.java:434)',
    '\tat org.postgresql.jdbc.PgPreparedStatement.executeWithFlags(PgPreparedStatement.java:194)',
    '\tat org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:155)',
    '\tat com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)',
    '\tat com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeUpdate(HikariProxyPreparedStatement.java)',
    '\tat org.hibernate.engine.jdbc.internal.ResultSetReturnImpl.executeUpdate(ResultSetReturnImpl.java:194)',
  );

  // Add realistic Hikari/AOP/Reflection chain inside Caused by to mirror real prod logs
  const pgPoolNoise = [
    'org.hibernate.engine.jdbc.internal.ResultSetReturnImpl.lambda$executeUpdate$0(ResultSetReturnImpl.java:188)',
    'org.hibernate.engine.jdbc.spi.SqlStatementLogger.logStatement(SqlStatementLogger.java:149)',
    'org.hibernate.engine.jdbc.internal.JdbcCoordinatorImpl.coordinateWork(JdbcCoordinatorImpl.java:311)',
    'org.hibernate.engine.jdbc.internal.JdbcCoordinatorImpl.afterStatementExecution(JdbcCoordinatorImpl.java:278)',
    'org.hibernate.resource.jdbc.internal.ResourceRegistryStandardImpl.release(ResourceRegistryStandardImpl.java:142)',
    'org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.afterStatement(LogicalConnectionManagedImpl.java:171)',
    'org.hibernate.engine.jdbc.batch.internal.NonBatchingBatch.addToBatch(NonBatchingBatch.java:46)',
    'org.hibernate.engine.jdbc.batch.internal.AbstractBatchImpl.getBatchStatement(AbstractBatchImpl.java:151)',
    'org.hibernate.engine.jdbc.mutation.internal.PreparedStatementDetailsStandard.resolveStatement(PreparedStatementDetailsStandard.java:83)',
    'org.hibernate.engine.jdbc.mutation.internal.MutationExecutorSingleNonBatched.lambda$performNonBatchedOperations$0(MutationExecutorSingleNonBatched.java:61)',
    'org.hibernate.sql.exec.internal.JdbcParameterBinderImpl.bindParameterValues(JdbcParameterBinderImpl.java:67)',
    'org.hibernate.type.descriptor.jdbc.VarcharJdbcType$1.doBind(VarcharJdbcType.java:53)',
    'org.hibernate.type.descriptor.jdbc.BasicBinder.bind(BasicBinder.java:63)',
    'com.zaxxer.hikari.pool.ProxyConnection.prepareStatement(ProxyConnection.java:328)',
    'com.zaxxer.hikari.pool.HikariProxyConnection.prepareStatement(HikariProxyConnection.java)',
    'com.zaxxer.hikari.pool.PoolEntry.createPreparedStatement(PoolEntry.java:148)',
    'com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)',
    'com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:128)',
    'org.springframework.jdbc.datasource.DataSourceUtils.fetchConnection(DataSourceUtils.java:160)',
    'org.springframework.jdbc.datasource.DataSourceUtils.doGetConnection(DataSourceUtils.java:118)',
    'org.springframework.jdbc.datasource.TransactionAwareInvocationHandler.invoke(TransactionAwareInvocationHandler.java:114)',
    'org.postgresql.core.v3.QueryExecutorImpl.sendParse(QueryExecutorImpl.java:1544)',
    'org.postgresql.core.v3.QueryExecutorImpl.sendDescribePortal(QueryExecutorImpl.java:1661)',
    'org.postgresql.core.v3.QueryExecutorImpl.sendBind(QueryExecutorImpl.java:1603)',
    'org.postgresql.core.v3.QueryExecutorImpl.sendExecute(QueryExecutorImpl.java:1728)',
    'org.postgresql.core.v3.QueryExecutorImpl.sendSync(QueryExecutorImpl.java:1780)',
    'org.postgresql.core.PGStream.flush(PGStream.java:702)',
    'org.postgresql.core.VisibleBufferedInputStream.ensureBytes(VisibleBufferedInputStream.java:131)',
    'org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:149)',
    'org.postgresql.core.PGStream.receiveChar(PGStream.java:467)',
    'java.base/sun.nio.ch.NioSocketImpl.read(NioSocketImpl.java:346)',
    'java.base/sun.nio.ch.NioSocketImpl$1.read(NioSocketImpl.java:796)',
    'java.base/java.net.Socket$SocketInputStream.read(Socket.java:1099)',
    'java.base/sun.security.ssl.SSLSocketInputRecord.read(SSLSocketInputRecord.java:489)',
    'java.base/sun.security.ssl.SSLSocketInputRecord.readHeader(SSLSocketInputRecord.java:483)',
    'java.base/sun.security.ssl.SSLSocketInputRecord.bytesInCompletePacket(SSLSocketInputRecord.java:70)',
    'java.base/sun.security.ssl.SSLSocketImpl.readApplicationRecord(SSLSocketImpl.java:1461)',
    'java.base/sun.security.ssl.SSLSocketImpl$AppInputStream.read(SSLSocketImpl.java:1066)',
    'org.postgresql.core.PGStream.receive(PGStream.java:641)',
    'org.postgresql.core.PGStream.receiveInteger4(PGStream.java:538)',
    'org.postgresql.core.v3.QueryExecutorImpl.receivePacket(QueryExecutorImpl.java:2601)',
    'io.micrometer.tracing.otel.bridge.OtelTracer.currentSpan(OtelTracer.java:88)',
    'io.opentelemetry.context.ThreadLocalContextStorage.current(ThreadLocalContextStorage.java:46)',
    'io.opentelemetry.javaagent.shaded.instrumentation.jdbc.v1_0.JdbcPreparedStatementAdvice.onExit(JdbcPreparedStatementAdvice.java:52)',
    'java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)',
    'java.base/java.lang.reflect.Method.invoke(Method.java:580)',
    'org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:359)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.aop.framework.JdkDynamicAopProxy.invoke(JdkDynamicAopProxy.java:223)',
    'org.springframework.boot.autoconfigure.jdbc.DataSourceTransactionManagerAutoConfiguration.lambda$0(DataSourceTransactionManagerAutoConfiguration.java:62)',
    'org.springframework.jdbc.datasource.LazyConnectionDataSourceProxy$LazyConnectionInvocationHandler.invoke(LazyConnectionDataSourceProxy.java:411)',
    'org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:421)',
    'org.springframework.orm.jpa.vendor.HibernateJpaDialect.beginTransaction(HibernateJpaDialect.java:176)',
    'org.springframework.transaction.support.AbstractPlatformTransactionManager.startTransaction(AbstractPlatformTransactionManager.java:532)',
    'org.springframework.transaction.support.AbstractPlatformTransactionManager.getTransaction(AbstractPlatformTransactionManager.java:405)',
    'org.springframework.transaction.interceptor.TransactionAspectSupport.createTransactionIfNecessary(TransactionAspectSupport.java:617)',
    'org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:371)',
    'org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)',
    'org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)',
    'org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:727)',
    'java.base/java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)',
    'java.base/java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)',
    'java.base/java.lang.Thread.run(Thread.java:1583)',
  ];
  for (const frame of pgPoolNoise) {
    lines.push(`\tat ${frame}`);
  }
  lines.push('\t... 114 more');

  return lines.join('\n');
}

const WEBFLUX_REACTOR_SAMPLE = `2026-12-30T20:11:04.229+03:00 ERROR 29104 --- [checkout-gw] [or-http-epoll-4] a.w.r.e.AbstractErrorWebExceptionHandler : [6d9f1b4c-3]  500 Server Error for HTTP POST "/api/v2/checkout"

reactor.core.Exceptions$ReactiveException: com.acme.checkout.exception.PaymentGatewayTimeoutException: Stripe read timeout after 3000ms
\tat reactor.core.Exceptions.propagate(Exceptions.java:410)
\tat reactor.core.publisher.BlockingSingleSubscriber.blockingGet(BlockingSingleSubscriber.java:102)
\tat reactor.core.publisher.Mono.block(Mono.java:1779)
\tat com.acme.checkout.handler.CheckoutHandler.submitPayment(CheckoutHandler.java:84)
\tat reactor.core.publisher.MonoFlatMap$FlatMapMain.onNext(MonoFlatMap.java:132)
\tat reactor.core.publisher.Operators$MonoSubscriber.complete(Operators.java:1862)
\tat reactor.core.publisher.MonoFlatMap$FlatMapInner.onNext(MonoFlatMap.java:249)
\tat reactor.core.publisher.FluxMap$MapSubscriber.onNext(FluxMap.java:122)
\tat reactor.core.publisher.FluxPeekFuseable$PeekFuseableSubscriber.onNext(FluxPeekFuseable.java:210)
\tat reactor.core.publisher.Operators$ScalarSubscription.request(Operators.java:2571)
\tat reactor.core.publisher.FluxPeekFuseable$PeekFuseableSubscriber.request(FluxPeekFuseable.java:144)
\tat reactor.core.publisher.FluxMap$MapSubscriber.request(FluxMap.java:164)
\tat reactor.core.publisher.MonoFlatMap$FlatMapInner.onSubscribe(MonoFlatMap.java:238)
\tat reactor.core.publisher.FluxMap$MapSubscriber.onSubscribe(FluxMap.java:92)
\tat reactor.core.publisher.FluxPeekFuseable$PeekFuseableSubscriber.onSubscribe(FluxPeekFuseable.java:178)
\tat reactor.core.publisher.MonoJust.subscribe(MonoJust.java:55)
\tat reactor.core.publisher.Mono.subscribe(Mono.java:4568)
\tat reactor.core.publisher.MonoFlatMap$FlatMapMain.onNext(MonoFlatMap.java:165)
\tat reactor.core.publisher.Operators$MonoInnerProducerBase.complete(Operators.java:2864)
\tat reactor.core.publisher.MonoSingle$SingleSubscriber.onComplete(MonoSingle.java:180)
\tat reactor.core.publisher.MonoFlatMap$FlatMapMain.onComplete(MonoFlatMap.java:189)
\tat reactor.core.publisher.FluxOnErrorResume$ResumeSubscriber.onComplete(FluxOnErrorResume.java:92)
\tat reactor.netty.channel.FluxReceive.onInboundComplete(FluxReceive.java:415)
\tat reactor.netty.channel.ChannelOperations.onInboundComplete(ChannelOperations.java:446)
\tat reactor.netty.http.client.HttpClientOperations.onInboundNext(HttpClientOperations.java:782)
\tat reactor.netty.channel.ChannelOperationsHandler.channelRead(ChannelOperationsHandler.java:114)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:444)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:420)
\tat io.netty.channel.AbstractChannelHandlerContext.fireChannelRead(AbstractChannelHandlerContext.java:412)
\tat io.netty.handler.timeout.ReadTimeoutHandler.readTimedOut(ReadTimeoutHandler.java:150)
\tat io.netty.handler.timeout.ReadTimeoutHandler.channelRead(ReadTimeoutHandler.java:99)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:442)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:420)
\tat io.netty.channel.AbstractChannelHandlerContext.fireChannelRead(AbstractChannelHandlerContext.java:412)
\tat io.netty.handler.codec.ByteToMessageDecoder.fireChannelRead(ByteToMessageDecoder.java:346)
\tat io.netty.handler.codec.ByteToMessageDecoder.channelRead(ByteToMessageDecoder.java:318)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:444)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:420)
\tat io.netty.channel.AbstractChannelHandlerContext.fireChannelRead(AbstractChannelHandlerContext.java:412)
\tat io.netty.channel.DefaultChannelPipeline$HeadContext.channelRead(DefaultChannelPipeline.java:1410)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:440)
\tat io.netty.channel.AbstractChannelHandlerContext.invokeChannelRead(AbstractChannelHandlerContext.java:420)
\tat io.netty.channel.DefaultChannelPipeline.fireChannelRead(DefaultChannelPipeline.java:919)
\tat io.netty.channel.epoll.EpollSocketChannel$EpollSocketUnsafe.handleRead(EpollSocketChannel.java:166)
\tat io.netty.channel.epoll.EpollIoHandler.processReady(EpollIoHandler.java:509)
\tat io.netty.channel.epoll.EpollEventLoop.run(EpollEventLoop.java:475)
\tat io.netty.util.concurrent.SingleThreadEventExecutor$4.run(SingleThreadEventExecutor.java:997)
\tat io.netty.util.internal.ThreadExecutorMap$2.run(ThreadExecutorMap.java:74)
\tat io.netty.util.concurrent.FastThreadLocalRunnable.run(FastThreadLocalRunnable.java:30)
\tat java.base/java.lang.Thread.run(Thread.java:1583)
\tSuppressed: reactor.core.publisher.FluxOnAssembly$OnAssemblyException: 
Error has been observed at the following site(s):
\t*__checkpoint ⇢ HTTP POST "/api/v2/checkout" [ExceptionHandlingWebHandler]
\t|_ Mono.flatMap ⇢ at com.acme.checkout.client.PaymentClient.charge(PaymentClient.java:63)
\t|_ Mono.timeout ⇢ at com.acme.checkout.client.PaymentClient.charge(PaymentClient.java:68)
\t|_ Mono.retryWhen ⇢ at com.acme.checkout.service.CheckoutOrchestrator.execute(CheckoutOrchestrator.java:112)
\t|_ Mono.flatMap ⇢ at com.acme.checkout.handler.CheckoutHandler.submitPayment(CheckoutHandler.java:79)
Original Stack Trace:
\t\tat reactor.core.publisher.Mono.timeout(Mono.java:3940)
\t\tat reactor.core.publisher.Mono.retryWhen(Mono.java:3718)
\t\tat com.acme.checkout.service.CheckoutOrchestrator.execute(CheckoutOrchestrator.java:112)
\t\tat org.springframework.web.reactive.function.server.HandlerFunction.lambda$handle$0(HandlerFunction.java:65)
\t\tat org.springframework.web.reactive.function.server.RouterFunctions$ToWebHandler.lambda$handle$0(RouterFunctions.java:1244)
\t\tat org.springframework.web.server.handler.FilteringWebHandler.handle(FilteringWebHandler.java:54)
\t\tat org.springframework.web.server.handler.ExceptionWebFilter.handle(ExceptionWebFilter.java:70)
\t\tat org.springframework.web.server.handler.DefaultWebHandler.handle(DefaultWebHandler.java:77)
\t\tat org.springframework.http.server.reactive.EdgeServerHttpRequest.handle(EdgeServerHttpRequest.java:71)
\t\tat org.springframework.web.server.ReactiveWebHandlerAdapter.handle(ReactiveWebHandlerAdapter.java:55)
\t\tat org.springframework.web.reactive.function.server.HandlerFunction.handle(HandlerFunction.java:65)
\t\tat org.springframework.web.reactive.function.server.RouterFunctions$ToWebHandler.handle(RouterFunctions.java:1244)
\t\tat reactor.netty.http.server.HttpServer.handle(HttpServer.java:732)
\t\tat reactor.netty.http.server.HttpServerEndinfo.accept(HttpServer.java:318)
\t\tat reactor.netty.http.server.HttpServer.handle(HttpServer.java:732)
\t\tat io.netty.channel.DefaultChannelPipeline$HeadContext.channelRead(DefaultChannelPipeline.java:1410)
\t\tat io.netty.channel.DefaultChannelPipeline.fireChannelRead(DefaultChannelPipeline.java:919)
\t\tat io.netty.channel.epoll.EpollEventLoop.run(EpollEventLoop.java:475)
\t\tat java.base/java.lang.Thread.run(Thread.java:1583)
Caused by: com.acme.checkout.exception.PaymentGatewayTimeoutException: Stripe read timeout after 3000ms
\tat com.acme.checkout.client.PaymentClient.lambda$charge$0(PaymentClient.java:71)
\tat reactor.core.publisher.MonoTimeout$TimeoutMainSubscriber.onError(MonoTimeout.java:219)
\tat reactor.core.publisher.FluxOnErrorResume$ResumeSubscriber.onError(FluxOnErrorResume.java:106)
\tat reactor.core.publisher.Operators$MonoInnerProducerBase.onError(Operators.java:2872)
\tat reactor.core.publisher.MonoSingle$SingleSubscriber.onError(MonoSingle.java:150)
\tat reactor.core.publisher.MonoFlatMap$FlatMapMain.onError(MonoFlatMap.java:180)
\tat reactor.core.publisher.FluxMap$MapSubscriber.onError(FluxMap.java:134)
\tat reactor.core.publisher.FluxPeekFuseable$PeekFuseableSubscriber.onError(FluxPeekFuseable.java:234)
\tat reactor.core.publisher.FluxPeekFuseable$PeekFuseableSubscriber.onError(FluxPeekFuseable.java:234)
\tat reactor.core.publisher.MonoFlatMap$FlatMapMain.onError(MonoFlatMap.java:180)
\tat reactor.core.publisher.MonoWei.do(MonoWei.java:112)
\tat reactor.core.publisher.Mono.timeout(Mono.java:3940)
\tat reactor.core.publisher.Mono.retryWhen(Mono.java:3718)
\t... 18 more
Caused by: java.util.concurrent.TimeoutException: Did not observe any item or terminal signal within 3000ms in 'Mono.timeout'
\tat reactor.core.publisher.MonoTimeout$TimeoutMainSubscriber$TimeoutTimer.run(MonoTimeout.java:147)
\tat reactor.core.scheduler.TimedEmitter.run(TimedEmitter.java:76)
\tat io.netty.util.concurrent.ScheduledFutureTask.run(ScheduledFutureTask.java:159)
\tat io.netty.util.concurrent.AbstractEventExecutor.runTask(AbstractEventExecutor.java:173)
\tat io.netty.util.concurrent.DefaultEventExecutor.run(DefaultEventExecutor.java:66)
\tat io.netty.util.concurrent.SingleThreadEventExecutor$4.run(SingleThreadEventExecutor.java:997)
\tat io.netty.util.internal.ThreadExecutorMap$2.run(ThreadExecutorMap.java:74)
\tat io.netty.util.concurrent.FastThreadLocalRunnable.run(FastThreadLocalRunnable.java:30)
\tat java.base/java.lang.Thread.run(Thread.java:1583)`;

const HIBERNATE_LAZY_SAMPLE = `org.hibernate.LazyInitializationException: failed to lazily initialize a collection of role: com.acme.billing.domain.Invoice.lineItems: could not initialize proxy - no Session
\tat org.hibernate.collection.spi.AbstractPersistentCollection.throwLazyInitializationException(AbstractPersistentCollection.java:634) ~[hibernate-core-6.6.1.jar:6.6.1]
\tat org.hibernate.collection.spi.AbstractPersistentCollection.withTemporarySessionIfNeeded(AbstractPersistentCollection.java:217) ~[hibernate-core-6.6.1.jar:6.6.1]
\tat org.hibernate.collection.spi.AbstractPersistentCollection.initialize(AbstractPersistentCollection.java:613) ~[hibernate-core-6.6.1.jar:6.6.1]
\tat org.hibernate.collection.spi.AbstractPersistentCollection.read(AbstractPersistentCollection.java:136) ~[hibernate-core-6.6.1.jar:6.6.1]
\tat org.hibernate.collection.spi.PersistentBag.iterator(PersistentBag.java:367) ~[hibernate-core-6.6.1.jar:6.6.1]
\tat com.acme.billing.mapper.InvoiceMapper.toResponse(InvoiceMapper.java:41) ~[classes/:na]
\tat com.acme.billing.api.InvoiceController.getInvoice(InvoiceController.java:58) ~[classes/:na]
\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103) ~[na:na]
\tat java.base/java.lang.reflect.Method.invoke(Method.java:580) ~[na:na]
\tat org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:359) ~[spring-aop-6.2.0.jar:6.2.0]
\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:163) ~[spring-aop-6.2.0.jar:6.2.0]
\tat org.springframework.security.authorization.method.AuthorizationManagerBeforeMethodInterceptor.invoke(AuthorizationManagerBeforeMethodInterceptor.java:196) ~[spring-security-core-6.4.1.jar:6.4.1]
\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184) ~[spring-aop-6.2.0.jar:6.2.0]
\tat org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:727) ~[spring-aop-6.2.0.jar:6.2.0]
\tat com.acme.billing.api.InvoiceController$$SpringCGLIB$$0.getInvoice(<generated>) ~[classes/:na]
\tat org.springframework.web.method.support.InvocableHandlerMethod.doInvoke(InvocableHandlerMethod.java:255) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat org.springframework.web.servlet.mvc.method.annotation.ServletInvocableHandlerMethod.invokeAndHandle(ServletInvocableHandlerMethod.java:118) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.invokeHandlerMethod(RequestMappingHandlerAdapter.java:986) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1088) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat org.springframework.web.servlet.FrameworkServlet.processRequest(FrameworkServlet.java:1014) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat org.springframework.web.servlet.FrameworkServlet.doGet(FrameworkServlet.java:903) ~[spring-webmvc-6.2.0.jar:6.2.0]
\tat jakarta.servlet.http.HttpServlet.service(HttpServlet.java:564) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.springframework.security.web.FilterChainProxy.doFilter(FilterChainProxy.java:191) ~[spring-security-web-6.4.1.jar:6.4.1]
\tat org.springframework.web.filter.DelegatingFilterProxy.doFilter(DelegatingFilterProxy.java:278) ~[spring-web-6.2.0.jar:6.2.0]
\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:140) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:167) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1190) ~[tomcat-embed-core-10.1.33.jar:10.1.33]
\tat java.base/java.lang.Thread.run(Thread.java:1583) ~[na:na]
\tSuppressed: java.io.IOException: Audit stream closed unexpectedly while writing invoice=INV-2026-8841
\t\tat com.acme.billing.audit.AuditWriter.close(AuditWriter.java:47) ~[classes/:na]
\t\tat org.springframework.boot.actuate.audit.AuditEventReader.read(AuditEventReader.java:91) ~[spring-boot-actuator-3.4.0.jar:3.4.0]
\t\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184) ~[spring-aop-6.2.0.jar:6.2.0]
\t\tat org.springframework.aop.framework.JdkDynamicAopProxy.invoke(JdkDynamicAopProxy.java:223) ~[spring-aop-6.2.0.jar:6.2.0]
\t\t... 24 more`;

const KOTLIN_SECRETS_SAMPLE = `2026-12-30T21:05:19.102+03:00 ERROR 44120 --- [auth-sync] [DefaultDispatcher-worker-3] c.a.sync.TokenSyncJob : Sync failed for url=jdbc:postgresql://sync_user:s3cr3tPassw0rd!@db.internal:5432/prod_db auth="Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwicm9sZSI6ImFkbWluIn0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"

java.lang.IllegalStateException: Token refresh rejected with HTTP 401
\tat com.acme.sync.client.IdentityClient.refreshToken(IdentityClient.kt:58)
\tat com.acme.sync.client.IdentityClient$refreshToken$1.invokeSuspend(IdentityClient.kt)
\tat kotlin.coroutines.jvm.internal.BaseContinuationImpl.resumeWith(ContinuationImpl.kt:33)
\tat kotlinx.coroutines.DispatchedTask.run(DispatchedTask.kt:104)
\tat kotlinx.coroutines.internal.LimitedDispatcher$Worker.run(LimitedDispatcher.kt:111)
\tat kotlinx.coroutines.scheduling.TaskImpl.run(Tasks.kt:99)
\tat kotlinx.coroutines.scheduling.CoroutineScheduler.runSafely(CoroutineScheduler.kt:584)
\tat kotlinx.coroutines.scheduling.CoroutineScheduler$Worker.executeTask(CoroutineScheduler.kt:811)
\tat kotlinx.coroutines.scheduling.CoroutineScheduler$Worker.runWorker(CoroutineScheduler.kt:715)
\tat kotlinx.coroutines.scheduling.CoroutineScheduler$Worker.run(CoroutineScheduler.kt:702)
Caused by: org.springframework.web.client.HttpClientErrorException$Unauthorized: 401 Unauthorized on POST request for "https://idp.acme.internal/oauth/token"
\tat org.springframework.web.client.HttpClientErrorException.create(HttpClientErrorException.java:106)
\tat org.springframework.web.client.DefaultResponseErrorHandler.handleError(DefaultResponseErrorHandler.java:186)
\tat org.springframework.web.client.DefaultResponseErrorHandler.handleError(DefaultResponseErrorHandler.java:147)
\tat org.springframework.web.client.RestTemplate.handleResponse(RestTemplate.java:942)
\tat org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:891)
\tat org.springframework.web.client.RestTemplate.execute(RestTemplate.java:790)
\tat org.springframework.web.client.RestTemplate.postForEntity(RestTemplate.java:536)
\tat com.acme.sync.client.IdentityClient.exchange(IdentityClient.kt:92)
\tat com.acme.sync.client.IdentityClient.refreshToken(IdentityClient.kt:52)
\tat kotlin.coroutines.jvm.internal.BaseContinuationImpl.resumeWith(ContinuationImpl.kt:33)
\tat kotlinx.coroutines.DispatchedTask.run(DispatchedTask.kt:104)
\tat kotlinx.coroutines.scheduling.CoroutineScheduler$Worker.run(CoroutineScheduler.kt:702)`;

export const TRACE_SAMPLES: readonly TraceSample[] = [
  {
    id: 'spring-jpa',
    label: 'Spring Boot JPA',
    description: 'DataIntegrityViolationException + Tomcat + Security + Hibernate 6 + PostgreSQL',
    content: generateSpringBootDataIntegritySample(),
  },
  {
    id: 'webflux-reactor',
    label: 'WebFlux / Reactor',
    description: 'OnAssemblyException with |_ operator checkpoints + Netty event loop',
    content: WEBFLUX_REACTOR_SAMPLE,
  },
  {
    id: 'hibernate-suppressed',
    label: 'Hibernate + JARs',
    description: 'LazyInitializationException with Suppressed: block and Logback ~[jar:ver]',
    content: HIBERNATE_LAZY_SAMPLE,
  },
  {
    id: 'kotlin-secrets',
    label: 'Kotlin + Secrets',
    description: 'Kotlin coroutines stack trace with sample Bearer JWT & JDBC password',
    content: KOTLIN_SECRETS_SAMPLE,
  },
];
