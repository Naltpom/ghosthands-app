package expo.modules.homewidgets

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HomeWidgetsModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("HomeWidgets")

    Function("setState") { json: String ->
      WidgetState.save(context, json)
      redrawAll(context)
    }

    Function("pin") { name: String ->
      val manager = AppWidgetManager.getInstance(context)
      val widget = WIDGETS[name]
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && widget != null && manager.isRequestPinAppWidgetSupported &&
        manager.requestPinAppWidget(ComponentName(context, widget), null, null)
    }
  }
}
